/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, type User } from 'firebase/auth';
import { Phone } from 'lucide-react';
import { ActivityView } from './components/ActivityView';
import { CartDrawer } from './components/CartDrawer';
import { CategoryGridView } from './components/CategoryGridView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HomeDashboard } from './components/HomeDashboard';
import { LocationSection } from './components/LocationSection';
import { MenuItemsView } from './components/MenuItemsView';
import { ReservationModal } from './components/ReservationModal';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  checkIsAuthorizedAdmin,
  checkIsMenuSeeded,
  formatFirestoreMenuError,
  seedMenuToFirestoreOnce,
  subscribeMenuCategories,
  subscribeMenuItems,
} from './lib/menuService';
import {
  cancelOrderAtomically,
  cancelReservationInDb,
  createOrderInDb,
  createReservationInDb,
  subscribeCustomerOrders,
  subscribeCustomerReservations,
} from './lib/orderService';
import {
  AppView,
  CancellationReason,
  CartEntry,
  CategoryId,
  MenuCategory,
  MenuItem,
  PaymentMethod,
  RefundStatus,
  ReservationCancellationReason,
  ReservationRecord,
  ServiceMode,
  TakeAwayOrderRecord,
} from './types';

const STORAGE_KEYS = {
  dineInCart: 'star_annapurna_dine_in_cart',
  takeAwayCart: 'star_annapurna_take_away_cart',
} as const;

const CATEGORY_ID_REGEX = /^[a-zA-Z0-9_\-]{1,32}$/;

function parseHashToView(hash: string): AppView {
  const clean = hash.replace(/^#/, '').trim();
  if (!clean || clean === 'home') return { page: 'home' };
  if (clean === 'orders' || clean === 'reservations') return { page: 'activity' };

  const [modePart, catPart] = clean.split('/');
  if (modePart === 'dine-in' || modePart === 'take-away') {
    if (catPart && CATEGORY_ID_REGEX.test(catPart)) {
      return { page: 'items', mode: modePart, categoryId: catPart as CategoryId };
    }
    return { page: 'categories', mode: modePart };
  }
  return { page: 'home' };
}

function viewToHash(view: AppView): string {
  switch (view.page) {
    case 'home':
      return '#home';
    case 'categories':
      return `#${view.mode}`;
    case 'items':
      return `#${view.mode}/${view.categoryId}`;
    case 'activity':
      return '#orders';
  }
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function countCartItems(cart: Record<string, CartEntry>): number {
  return Object.values(cart).reduce((sum, entry) => sum + entry.quantity, 0);
}

interface CartSyncResult {
  syncedCart: Record<string, CartEntry>;
  notice: string;
}

function syncCartWithLiveMenu(
  cart: Record<string, CartEntry>,
  liveItems: MenuItem[],
  canSync: boolean,
): CartSyncResult {
  if (!canSync) return { syncedCart: cart, notice: '' };
  const byId: Record<string, MenuItem> = {};
  for (const item of liveItems) {
    byId[item.id] = item;
  }
  const next: Record<string, CartEntry> = {};
  const removedNames: string[] = [];
  const priceChangedNames: string[] = [];

  for (const [id, entry] of Object.entries(cart)) {
    const live = byId[id];
    if (!live || live.available === false) {
      removedNames.push(entry.item.name);
      continue;
    }
    if (live.price !== entry.item.price) {
      priceChangedNames.push(live.name);
    }
    next[id] = { item: live, quantity: entry.quantity };
  }

  const parts: string[] = [];
  if (removedNames.length > 0) {
    parts.push(
      `Removed unavailable item${removedNames.length > 1 ? 's' : ''}: ${removedNames.join(', ')}.`,
    );
  }
  if (priceChangedNames.length > 0) {
    parts.push(
      `Updated live price${priceChangedNames.length > 1 ? 's' : ''} for: ${priceChangedNames.join(', ')}.`,
    );
  }
  return { syncedCart: next, notice: parts.join(' ') };
}

function StarAnnapurnaApp() {
  const [view, setView] = useState<AppView>(() => parseHashToView(window.location.hash));
  const [activeMode, setActiveMode] = useState<ServiceMode>('dine-in');
  const [pickupTime, setPickupTime] = useState('ASAP · 20 min');

  const [dineInCart, setDineInCart] = useState<Record<string, CartEntry>>(() =>
    readStorage(STORAGE_KEYS.dineInCart, {}),
  );
  const [takeAwayCart, setTakeAwayCart] = useState<Record<string, CartEntry>>(() =>
    readStorage(STORAGE_KEYS.takeAwayCart, {}),
  );

  // Firebase Auth state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  // Real-time Firestore state for the shared menu catalog
  const [menuCategories, setMenuCategories] = useState<MenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [itemsLoaded, setItemsLoaded] = useState(false);
  const [categoriesError, setCategoriesError] = useState('');
  const [itemsError, setItemsError] = useState('');
  const [seedError, setSeedError] = useState('');
  const [menuRetryKey, setMenuRetryKey] = useState(0);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [menuSeeded, setMenuSeeded] = useState<boolean | null>(null);
  const [seedingMenu, setSeedingMenu] = useState(false);

  // Real-time Firestore state for the signed-in customer
  const [customerOrders, setCustomerOrders] = useState<TakeAwayOrderRecord[]>([]);
  const [customerReservations, setCustomerReservations] = useState<ReservationRecord[]>([]);
  const [activitySyncError, setActivitySyncError] = useState('');

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [cartDrawerMode, setCartDrawerMode] = useState<ServiceMode>('dine-in');
  const [reserveModalOpen, setReserveModalOpen] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  // Listen for Google Maps quota/auth failure events
  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Startup Firestore connection check
  useEffect(() => {
    void testConnection();
  }, []);

  // Real-time subscriptions to shared menuCategories & menuItems (public read)
  useEffect(() => {
    const unsubCategories = subscribeMenuCategories(
      (cats) => {
        setMenuCategories(cats);
        setCategoriesLoaded(true);
        setCategoriesError('');
      },
      (err) => {
        setCategoriesLoaded(true);
        setCategoriesError(formatFirestoreMenuError(err, 'menu categories'));
      },
    );

    const unsubItems = subscribeMenuItems(
      (items) => {
        setMenuItems(items);
        setItemsLoaded(true);
        setItemsError('');
      },
      (err) => {
        setItemsLoaded(true);
        setItemsError(formatFirestoreMenuError(err, 'menu items'));
      },
    );

    return () => {
      unsubCategories();
      unsubItems();
    };
  }, [menuRetryKey]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Check admin status & immutable menuSeed sentinel (only when verified)
  const uid = user?.uid ?? null;
  const emailVerified = Boolean(user?.emailVerified);
  const userEmail = user?.email ?? null;

  useEffect(() => {
    let active = true;
    if (!authReady || !uid || !emailVerified) {
      setIsAdminUser(false);
      setMenuSeeded(null);
      return;
    }

    void (async () => {
      const adminOk = await checkIsAuthorizedAdmin(uid, userEmail, emailVerified);
      if (!active) return;
      setIsAdminUser(adminOk);
      if (adminOk) {
        const alreadySeeded = await checkIsMenuSeeded();
        if (!active) return;
        setMenuSeeded(alreadySeeded);
      } else {
        setMenuSeeded(null);
      }
    })();

    return () => {
      active = false;
    };
  }, [authReady, uid, userEmail, emailVerified]);

  // Subscribe to customer's own orders & reservations
  useEffect(() => {
    if (!authReady || !uid || !emailVerified) {
      setCustomerOrders([]);
      setCustomerReservations([]);
      setActivitySyncError('');
      return;
    }

    const unsubOrders = subscribeCustomerOrders(
      uid,
      (orders) => {
        setCustomerOrders(orders);
        setActivitySyncError('');
      },
      (err) => {
        console.error('Customer orders subscription error:', err);
        setActivitySyncError('Unable to sync live orders right now. Please refresh.');
      },
    );
    const unsubReservations = subscribeCustomerReservations(
      uid,
      (reservations) => {
        setCustomerReservations(reservations);
        setActivitySyncError('');
      },
      (err) => {
        console.error('Customer reservations subscription error:', err);
        setActivitySyncError('Unable to sync live reservations right now. Please refresh.');
      },
    );
    return () => {
      unsubOrders();
      unsubReservations();
    };
  }, [authReady, uid, emailVerified]);

  // Sync hash navigation with browser back/forward buttons
  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashToView(window.location.hash);
      setView(next);
      if (next.page === 'categories' || next.page === 'items') {
        setActiveMode(next.mode);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Persist local carts
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.dineInCart, JSON.stringify(dineInCart));
    } catch {
      // ignore storage quota errors
    }
  }, [dineInCart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.takeAwayCart, JSON.stringify(takeAwayCart));
    } catch {
      // ignore storage quota errors
    }
  }, [takeAwayCart]);

  const navigate = (next: AppView) => {
    setView(next);
    if (next.page === 'categories' || next.page === 'items') {
      setActiveMode(next.mode);
    }
    const targetHash = viewToHash(next);
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignIn = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const addItemToModeCart = (mode: ServiceMode, item: MenuItem) => {
    if (item.available === false) return;
    const setter = mode === 'dine-in' ? setDineInCart : setTakeAwayCart;
    setter((prev) => {
      const existing = prev[item.id];
      return {
        ...prev,
        [item.id]: {
          item,
          quantity: existing ? existing.quantity + 1 : 1,
        },
      };
    });
  };

  const updateModeCartQuantity = (mode: ServiceMode, itemId: string, delta: number) => {
    const setter = mode === 'dine-in' ? setDineInCart : setTakeAwayCart;
    setter((prev) => {
      const existing = prev[itemId];
      if (!existing) return prev;
      const nextQty = existing.quantity + delta;
      if (nextQty <= 0) {
        const next = { ...prev };
        delete next[itemId];
        return next;
      }
      return {
        ...prev,
        [itemId]: { ...existing, quantity: nextQty },
      };
    });
  };

  const clearModeCart = (mode: ServiceMode) => {
    if (mode === 'dine-in') {
      setDineInCart({});
    } else {
      setTakeAwayCart({});
    }
  };

  const handleOpenCart = (mode: ServiceMode) => {
    setCartDrawerMode(mode);
    setCartDrawerOpen(true);
  };

  const handleConfirmReservation = async (
    record: Omit<ReservationRecord, 'id' | 'ownerId' | 'status' | 'createdAt'>,
  ): Promise<ReservationRecord> => {
    if (!user || !user.emailVerified) {
      throw new Error('Please sign in with a verified Google account to reserve a table.');
    }
    await user.getIdToken();
    const created = await createReservationInDb(user.uid, record);
    setDineInCart({});
    return created;
  };

  const handlePlaceTakeAwayOrder = async (input: {
    customerName: string;
    phone: string;
    pickupTime: string;
    notes: string;
    paymentMethod: PaymentMethod;
    items: { name: string; quantity: number; price: number }[];
    subtotal: number;
    gst: number;
    packaging: number;
    total: number;
  }): Promise<TakeAwayOrderRecord> => {
    if (!user) {
      throw new Error('Please sign in with Google to place your order.');
    }
    const created = await createOrderInDb({
      ownerId: user.uid,
      ...input,
    });
    setTakeAwayCart({});
    return created;
  };

  const handleCancelOrder = async (
    orderId: string,
    reason: CancellationReason,
    note: string,
  ): Promise<{ refundStatus: RefundStatus }> => {
    if (!user) {
      throw new Error('Please sign in to cancel your order.');
    }
    const result = await cancelOrderAtomically(orderId, user.uid, reason, note);
    return { refundStatus: result.refundStatus };
  };

  const handleCancelReservation = async (
    id: string,
    reason: ReservationCancellationReason,
  ) => {
    if (!user) {
      throw new Error('Please sign in to cancel your reservation.');
    }
    await cancelReservationInDb(id, user.uid, reason);
  };

  const handleSeedMenu = async () => {
    if (!user || !isAdminUser || seedingMenu) return;
    setSeedingMenu(true);
    setSeedError('');
    try {
      const result = await seedMenuToFirestoreOnce(user.uid);
      if (result.seeded || result.reason === 'already-seeded') {
        setMenuSeeded(true);
      }
    } catch (error) {
      setSeedError(
        error instanceof Error
          ? error.message
          : 'Unable to sync the menu catalog to Firebase.',
      );
    } finally {
      setSeedingMenu(false);
    }
  };

  const handleRetryMenu = () => {
    setCategoriesError('');
    setItemsError('');
    setSeedError('');
    setCategoriesLoaded(false);
    setItemsLoaded(false);
    setMenuRetryKey((k) => k + 1);
  };

  const menuLoading = !categoriesLoaded || !itemsLoaded;
  const menuError = [categoriesError, itemsError, seedError].filter(Boolean).join(' ');
  const canSyncCart = itemsLoaded && !itemsError;

  const dineInSync = useMemo(
    () => syncCartWithLiveMenu(dineInCart, menuItems, canSyncCart),
    [dineInCart, menuItems, canSyncCart],
  );
  const takeAwaySync = useMemo(
    () => syncCartWithLiveMenu(takeAwayCart, menuItems, canSyncCart),
    [takeAwayCart, menuItems, canSyncCart],
  );
  const liveDineInCart = dineInSync.syncedCart;
  const liveTakeAwayCart = takeAwaySync.syncedCart;

  const availableMenuItems = useMemo(
    () => menuItems.filter((item) => item.available !== false),
    [menuItems],
  );

  const canSeedMenu =
    isAdminUser &&
    !menuError &&
    menuSeeded === false &&
    menuCategories.length === 0 &&
    menuItems.length === 0;

  const dineInCount = countCartItems(liveDineInCart);
  const takeAwayCount = countCartItems(liveTakeAwayCart);
  const savedActivityCount =
    customerOrders.filter((o) => o.status !== 'Cancelled' && o.status !== 'Completed').length +
    customerReservations.filter((r) => r.status !== 'Cancelled').length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6EEDF] text-[#321E11]">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <Header
        view={view}
        activeMode={activeMode}
        dineInCount={dineInCount}
        takeAwayCount={takeAwayCount}
        savedActivityCount={savedActivityCount}
        onNavigateHome={() => navigate({ page: 'home' })}
        onOpenMode={(mode) => navigate({ page: 'categories', mode })}
        onOpenActivity={() => navigate({ page: 'activity' })}
        onOpenCart={handleOpenCart}
        onOpenReserveModal={() => setReserveModalOpen(true)}
      />

      <main className="flex-1">
        {view.page === 'home' && (
          <HomeDashboard onSelectMode={(mode) => navigate({ page: 'categories', mode })} />
        )}

        {view.page === 'categories' && (
          <CategoryGridView
            mode={view.mode}
            categories={menuCategories}
            items={availableMenuItems}
            menuLoading={menuLoading}
            menuError={menuError}
            canSeedMenu={canSeedMenu}
            seedingMenu={seedingMenu}
            pickupTime={pickupTime}
            onPickupTimeChange={setPickupTime}
            onBackHome={() => navigate({ page: 'home' })}
            onSelectCategory={(categoryId) =>
              navigate({ page: 'items', mode: view.mode, categoryId })
            }
            onSwitchMode={(nextMode) => navigate({ page: 'categories', mode: nextMode })}
            onOpenReserveModal={() => setReserveModalOpen(true)}
            onSeedMenu={() => void handleSeedMenu()}
            onRetryMenu={handleRetryMenu}
          />
        )}

        {view.page === 'items' && (
          <MenuItemsView
            mode={view.mode}
            categoryId={view.categoryId}
            categories={menuCategories}
            items={availableMenuItems}
            menuLoading={menuLoading}
            menuError={menuError}
            cart={view.mode === 'dine-in' ? liveDineInCart : liveTakeAwayCart}
            onBackHome={() => navigate({ page: 'home' })}
            onBackCategories={() => navigate({ page: 'categories', mode: view.mode })}
            onSwitchCategory={(categoryId) =>
              navigate({ page: 'items', mode: view.mode, categoryId })
            }
            onAddItem={(item) => addItemToModeCart(view.mode, item)}
            onUpdateQuantity={(itemId, delta) =>
              updateModeCartQuantity(view.mode, itemId, delta)
            }
            onOpenCart={() => handleOpenCart(view.mode)}
            onRetryMenu={handleRetryMenu}
          />
        )}

        {view.page === 'activity' && (
          <>
            {activitySyncError && (
              <div
                role="alert"
                className="max-w-[1140px] mx-auto px-4 sm:px-6 lg:px-10 pt-6"
              >
                <div className="rounded-2xl bg-[#FDECEA] border border-[#E5B8B2] px-5 py-3.5 text-sm font-medium text-[#8C2D22]">
                  {activitySyncError}
                </div>
              </div>
            )}
            <ActivityView
              isAuthenticated={Boolean(user && user.emailVerified)}
              authReady={authReady}
              reservations={customerReservations}
              orders={customerOrders}
              onBackHome={() => navigate({ page: 'home' })}
              onSignIn={() => void handleSignIn()}
              onExploreMode={(mode) => navigate({ page: 'categories', mode })}
              onCancelOrder={handleCancelOrder}
              onCancelReservation={handleCancelReservation}
            />
          </>
        )}
      </main>

      {/* Google Map & Location section */}
      <LocationSection quotaExceeded={gmpQuotaExceeded} />

      {/* Quiet, refined footer */}
      <footer className="bg-[#26150B] text-[#F6EEDF]/80 border-t border-[#D9AC54]/20">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 py-8 flex flex-col sm:flex-row items-center justify-between gap-5 text-xs sm:text-sm">
          <div className="text-center sm:text-left space-y-1.5">
            <div>
              <span className="font-serif font-bold tracking-[0.06em] text-[#FFFDF8]">
                STAR <span className="text-[#E9C878]">ANNAPURNA</span>
              </span>
              <span aria-hidden="true" className="mx-2.5 text-[#D9AC54]/50">·</span>
              <span>Indian Multi-Cuisine Restaurant</span>
              <span aria-hidden="true" className="hidden sm:inline mx-2.5 text-[#D9AC54]/50">·</span>
              <span className="block sm:inline mt-1 sm:mt-0 text-[#F6EEDF]/60">
                Open Daily 11:30 AM – 11:00 PM
              </span>
            </div>
            <div>
              <a
                href="tel:08693935656"
                className="inline-flex items-center gap-1.5 font-semibold tracking-[0.06em] text-[#E9C878] hover:text-[#FFFDF8] transition-colors tabular-nums"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                <span>086939 35656</span>
              </a>
            </div>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap justify-center items-center gap-5 text-[#F6EEDF]/75">
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="hover:text-[#E9C878] transition-colors cursor-pointer whitespace-nowrap"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'categories', mode: 'dine-in' })}
              className="hover:text-[#E9C878] transition-colors cursor-pointer whitespace-nowrap"
            >
              Dine In
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'categories', mode: 'take-away' })}
              className="hover:text-[#E9C878] transition-colors cursor-pointer whitespace-nowrap"
            >
              Take Away
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'activity' })}
              className="hover:text-[#E9C878] transition-colors cursor-pointer whitespace-nowrap"
            >
              My Orders
            </button>
          </nav>
        </div>
      </footer>

      {/* Separate Slide-Over Cart / Table Pre-Order Drawer */}
      <CartDrawer
        open={cartDrawerOpen}
        mode={cartDrawerMode}
        cart={cartDrawerMode === 'dine-in' ? liveDineInCart : liveTakeAwayCart}
        pickupTime={pickupTime}
        isAuthenticated={Boolean(user && user.emailVerified)}
        cartNotice={cartDrawerMode === 'dine-in' ? dineInSync.notice : takeAwaySync.notice}
        onPickupTimeChange={setPickupTime}
        onClose={() => setCartDrawerOpen(false)}
        onSignIn={handleSignIn}
        onUpdateQuantity={(itemId, delta) =>
          updateModeCartQuantity(cartDrawerMode, itemId, delta)
        }
        onClearCart={() => clearModeCart(cartDrawerMode)}
        onProceedToReserve={() => setReserveModalOpen(true)}
        onPlaceTakeAwayOrder={handlePlaceTakeAwayOrder}
      />

      {/* Dine-In Table Reservation Modal */}
      <ReservationModal
        open={reserveModalOpen}
        preOrderCart={liveDineInCart}
        isAuthenticated={Boolean(user && user.emailVerified)}
        onClose={() => setReserveModalOpen(false)}
        onSignIn={handleSignIn}
        onConfirmReservation={handleConfirmReservation}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StarAnnapurnaApp />
    </ErrorBoundary>
  );
}
