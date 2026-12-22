/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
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
import { MENU_CATEGORIES } from './data/menu';
import { auth, googleProvider, testConnection } from './lib/firebase';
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
  MenuItem,
  PaymentMethod,
  RefundStatus,
  ReservationRecord,
  ServiceMode,
  TakeAwayOrderRecord,
} from './types';

const STORAGE_KEYS = {
  dineInCart: 'star_annapurna_dine_in_cart',
  takeAwayCart: 'star_annapurna_take_away_cart',
} as const;

const VALID_CATEGORY_IDS = new Set<CategoryId>(MENU_CATEGORIES.map((c) => c.id));

function parseHashToView(hash: string): AppView {
  const clean = hash.replace(/^#/, '').trim();
  if (!clean || clean === 'home') return { page: 'home' };
  if (clean === 'orders' || clean === 'reservations') return { page: 'activity' };

  const [modePart, catPart] = clean.split('/');
  if (modePart === 'dine-in' || modePart === 'take-away') {
    if (catPart && VALID_CATEGORY_IDS.has(catPart as CategoryId)) {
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

  // Real-time Firestore state for the signed-in customer
  const [customerOrders, setCustomerOrders] = useState<TakeAwayOrderRecord[]>([]);
  const [customerReservations, setCustomerReservations] = useState<ReservationRecord[]>([]);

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

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Subscribe to customer's own orders & reservations
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !user?.emailVerified) {
      setCustomerOrders([]);
      setCustomerReservations([]);
      return;
    }

    const unsubOrders = subscribeCustomerOrders(uid, setCustomerOrders);
    const unsubReservations = subscribeCustomerReservations(uid, setCustomerReservations);
    return () => {
      unsubOrders();
      unsubReservations();
    };
  }, [authReady, uid, user?.emailVerified]);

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
    if (!user) {
      throw new Error('Please sign in with Google to reserve a table.');
    }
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

  const handleCancelReservation = async (id: string) => {
    await cancelReservationInDb(id);
  };

  const dineInCount = countCartItems(dineInCart);
  const takeAwayCount = countCartItems(takeAwayCart);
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
            pickupTime={pickupTime}
            onPickupTimeChange={setPickupTime}
            onBackHome={() => navigate({ page: 'home' })}
            onSelectCategory={(categoryId) =>
              navigate({ page: 'items', mode: view.mode, categoryId })
            }
            onSwitchMode={(nextMode) => navigate({ page: 'categories', mode: nextMode })}
            onOpenReserveModal={() => setReserveModalOpen(true)}
          />
        )}

        {view.page === 'items' && (
          <MenuItemsView
            mode={view.mode}
            categoryId={view.categoryId}
            cart={view.mode === 'dine-in' ? dineInCart : takeAwayCart}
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
          />
        )}

        {view.page === 'activity' && (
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
        cart={cartDrawerMode === 'dine-in' ? dineInCart : takeAwayCart}
        pickupTime={pickupTime}
        isAuthenticated={Boolean(user && user.emailVerified)}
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
        preOrderCart={dineInCart}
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
