import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { MENU_CATEGORIES, MENU_ITEMS } from '../data/menu';
import { CategoryId, DietaryType, MenuCategory, MenuItem, SpiceLevel } from '../types';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

const MENU_SEED_DOC_PATH = ['appMeta', 'menuSeed'] as const;

function getSafeNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
}

function getErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as { code?: unknown }).code ?? '').toLowerCase();
  }
  return '';
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error ?? '');
}

/**
 * Translates Firestore subscription errors into clear, user-facing messages
 * covering permission denials, offline/network failures, and quota limits.
 */
export function formatFirestoreMenuError(error: unknown, resourceLabel: string): string {
  const code = getErrorCode(error);
  const msg = getErrorMessage(error).toLowerCase();

  if (code.includes('permission-denied') || msg.includes('missing or insufficient permissions')) {
    return `Permission denied while reading ${resourceLabel} from Firebase. Please verify Firestore security rules and try again.`;
  }

  if (
    code.includes('unavailable') ||
    code.includes('deadline-exceeded') ||
    msg.includes('client is offline') ||
    msg.includes('network') ||
    msg.includes('failed to fetch')
  ) {
    return `Network error while connecting to the Star Annapurna database for ${resourceLabel}. Please check your internet connection and retry.`;
  }

  if (code.includes('resource-exhausted') || msg.includes('quota exceeded')) {
    return `Daily database quota reached while loading ${resourceLabel}. Quota resets at midnight Pacific.`;
  }

  return `Unable to load ${resourceLabel} from Firebase right now. Please try again.`;
}

function mapCategoryDoc(id: string, data: Record<string, unknown>): MenuCategory {
  const rawName = String(data.name ?? '').trim();
  const rawSort = Number(data.sortOrder);
  return {
    id: String(data.categoryId ?? id).trim() as CategoryId,
    name: rawName || id,
    count: getSafeNumber(data.count, 0),
    tagline: String(data.tagline ?? '').trim(),
    image: String(data.image ?? '').trim(),
    imageAlt: String(data.imageAlt ?? rawName ?? id).trim(),
    sortOrder: Number.isFinite(rawSort) ? rawSort : 0,
  };
}

function mapMenuItemDoc(id: string, data: Record<string, unknown>): MenuItem {
  const dietary: DietaryType = data.dietary === 'non-veg' ? 'non-veg' : 'veg';
  const spice: SpiceLevel =
    data.spice === 'Mild' || data.spice === 'Spicy' ? data.spice : 'Medium';
  const rawSort = Number(data.sortOrder);

  return {
    id: String(data.itemId ?? id).trim(),
    categoryId: String(data.categoryId ?? '').trim() as CategoryId,
    name: String(data.name ?? '').trim(),
    description: String(data.description ?? '').trim(),
    price: getSafeNumber(data.price, 0),
    dietary,
    spice,
    signature: Boolean(data.signature),
    available: data.available !== false,
    sortOrder: Number.isFinite(rawSort) ? rawSort : 0,
  };
}

/**
 * Checks whether the signed-in, verified user is an authorized Star Annapurna admin.
 */
export async function checkIsAuthorizedAdmin(
  uid: string,
  email: string | null | undefined,
  emailVerified: boolean,
): Promise<boolean> {
  if (!emailVerified) return false;
  if (email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

/**
 * Checks the immutable one-time menu seed sentinel (admin-only read).
 */
export async function checkIsMenuSeeded(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, MENU_SEED_DOC_PATH[0], MENU_SEED_DOC_PATH[1]));
    return snap.exists();
  } catch {
    return false;
  }
}

/**
 * Real-time subscription to shared Firestore menu categories.
 * Publicly readable; bounded to 100 docs.
 */
export function subscribeMenuCategories(
  onData: (categories: MenuCategory[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'menuCategories';
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapCategoryDoc(d.id, d.data()))
        .filter((cat) => cat.id.length > 0 && cat.name.length > 0)
        .sort((a, b) => {
          const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
          return orderDiff !== 0 ? orderDiff : a.name.localeCompare(b.name);
        });
      onData(list);
    },
    (error) => {
      console.error(`Firestore listener error on ${path}:`, error);
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

/**
 * Real-time subscription to shared Firestore menu items.
 * Publicly readable; bounded to 500 docs.
 */
export function subscribeMenuItems(
  onData: (items: MenuItem[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'menuItems';
  const q = query(collection(db, path), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapMenuItemDoc(d.id, d.data()))
        .filter((item) => item.id.length > 0 && item.name.length > 0)
        .sort((a, b) => {
          const orderDiff = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
          return orderDiff !== 0 ? orderDiff : a.name.localeCompare(b.name);
        });
      onData(list);
    },
    (error) => {
      console.error(`Firestore listener error on ${path}:`, error);
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export interface SeedMenuResult {
  seeded: boolean;
  reason: 'seeded' | 'already-seeded' | 'already-populated';
  categoriesCount: number;
  itemsCount: number;
}

/**
 * One-time atomic seed of the 7 food categories and 77 food items into Firestore.
 * Strictly guarded by:
 * 1. Firestore rules (admin-only writes, immutable appMeta/menuSeed sentinel).
 * 2. Sentinel document existence check.
 * 3. Emptiness check on menuCategories & menuItems so Admin Panel edits are NEVER overwritten.
 */
export async function seedMenuToFirestoreOnce(adminUid: string): Promise<SeedMenuResult> {
  const seedRef = doc(db, MENU_SEED_DOC_PATH[0], MENU_SEED_DOC_PATH[1]);

  try {
    const existingSeed = await getDoc(seedRef);
    if (existingSeed.exists()) {
      return {
        seeded: false,
        reason: 'already-seeded',
        categoriesCount: 0,
        itemsCount: 0,
      };
    }

    const [catSnap, itemSnap] = await Promise.all([
      getDocs(query(collection(db, 'menuCategories'), limit(1))),
      getDocs(query(collection(db, 'menuItems'), limit(1))),
    ]);

    if (!catSnap.empty || !itemSnap.empty) {
      return {
        seeded: false,
        reason: 'already-populated',
        categoriesCount: 0,
        itemsCount: 0,
      };
    }

    // Step 1: Write all 7 categories first so category existence checks succeed for every item.
    const catBatch = writeBatch(db);
    MENU_CATEGORIES.forEach((cat, idx) => {
      const catRef = doc(db, 'menuCategories', cat.id);
      catBatch.set(catRef, {
        categoryId: cat.id,
        name: cat.name.slice(0, 60),
        tagline: cat.tagline.slice(0, 200),
        image: cat.image.slice(0, 300),
        imageAlt: cat.imageAlt.slice(0, 200),
        sortOrder: idx,
        count: cat.count,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await catBatch.commit();

    // Step 2: Write items in chunks of 10 to stay safely within Firestore's
    // per-batch security rule document-access limit (existsAfter + isAdmin).
    const ITEM_CHUNK_SIZE = 10;
    for (let start = 0; start < MENU_ITEMS.length; start += ITEM_CHUNK_SIZE) {
      const chunk = MENU_ITEMS.slice(start, start + ITEM_CHUNK_SIZE);
      const itemBatch = writeBatch(db);
      chunk.forEach((item, offset) => {
        const itemRef = doc(db, 'menuItems', item.id);
        itemBatch.set(itemRef, {
          itemId: item.id,
          categoryId: item.categoryId,
          name: item.name.slice(0, 120),
          description: item.description.slice(0, 300),
          price: Number(item.price),
          dietary: item.dietary,
          spice: item.spice,
          signature: Boolean(item.signature),
          available: true,
          sortOrder: start + offset,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await itemBatch.commit();
    }

    // Step 3: Commit the immutable one-time sentinel only after all categories & items succeed.
    const seedBatch = writeBatch(db);
    seedBatch.set(seedRef, {
      seeded: true,
      categoryCount: MENU_CATEGORIES.length,
      itemCount: MENU_ITEMS.length,
      seededBy: adminUid,
      seededAt: serverTimestamp(),
    });
    await seedBatch.commit();

    return {
      seeded: true,
      reason: 'seeded',
      categoriesCount: MENU_CATEGORIES.length,
      itemsCount: MENU_ITEMS.length,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'menuCategories');
  }
}
