import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  AdminNotificationRecord,
  CancellationReason,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  RefundStatus,
  ReservationRecord,
  TakeAwayOrderRecord,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

function formatTimestamp(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }
  if (typeof ts === 'string' && ts.length > 0) return ts;
  return 'Just now';
}

function mapOrderDoc(id: string, data: Record<string, unknown>): TakeAwayOrderRecord {
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
    customerName: String(data.customerName ?? ''),
    phone: String(data.phone ?? ''),
    pickupTime: String(data.pickupTime ?? ''),
    notes: String(data.notes ?? ''),
    items: Array.isArray(data.items)
      ? (data.items as { name: string; quantity: number; price: number }[])
      : [],
    subtotal: Number(data.subtotal ?? 0),
    gst: Number(data.gst ?? 0),
    packaging: Number(data.packaging ?? 0),
    total: Number(data.total ?? 0),
    paymentMethod:
      data.paymentMethod === 'Online Payment' ? 'Online Payment' : 'Cash on Delivery',
    paymentStatus: (data.paymentStatus as PaymentStatus) ?? 'Pending',
    refundStatus: (data.refundStatus as RefundStatus) ?? 'None',
    status: (data.status as OrderStatus) ?? 'Placed',
    cancellationReason: String(data.cancellationReason ?? ''),
    cancellationNote: String(data.cancellationNote ?? ''),
    cancelledAt: data.cancelledAt ? formatTimestamp(data.cancelledAt) : null,
    createdAt: formatTimestamp(data.createdAt),
    updatedAt: data.updatedAt ? formatTimestamp(data.updatedAt) : undefined,
  };
}

function mapReservationDoc(id: string, data: Record<string, unknown>): ReservationRecord {
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : undefined,
    guestName: String(data.guestName ?? ''),
    phone: String(data.phone ?? ''),
    date: String(data.date ?? ''),
    timeSlot: String(data.timeSlot ?? ''),
    guests: Number(data.guests ?? 2),
    seating: (data.seating as ReservationRecord['seating']) ?? 'Family Booth',
    notes: String(data.notes ?? ''),
    preOrderItems: Array.isArray(data.preOrderItems)
      ? (data.preOrderItems as { name: string; quantity: number; price: number }[])
      : [],
    preOrderTotal: Number(data.preOrderTotal ?? 0),
    status: data.status === 'Cancelled' ? 'Cancelled' : 'Confirmed',
    createdAt: formatTimestamp(data.createdAt),
  };
}

function mapNotificationDoc(
  id: string,
  data: Record<string, unknown>,
): AdminNotificationRecord {
  return {
    id,
    orderId: String(data.orderId ?? id),
    ownerId: String(data.ownerId ?? ''),
    type: 'order_cancelled',
    customerName: String(data.customerName ?? ''),
    phone: String(data.phone ?? ''),
    cancellationReason: String(data.cancellationReason ?? ''),
    cancellationNote: String(data.cancellationNote ?? ''),
    paymentMethod:
      data.paymentMethod === 'Online Payment' ? 'Online Payment' : 'Cash on Delivery',
    refundStatus: (data.refundStatus as RefundStatus) ?? 'None',
    total: Number(data.total ?? 0),
    read: Boolean(data.read),
    createdAt: formatTimestamp(data.createdAt),
  };
}

export function canCustomerCancelOrder(status: OrderStatus): boolean {
  return status === 'Placed' || status === 'Confirmed';
}

export function subscribeCustomerOrders(
  uid: string,
  onData: (orders: TakeAwayOrderRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'orders';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({
          record: mapOrderDoc(d.id, d.data()),
          sortMs: d.data().createdAt instanceof Timestamp ? d.data().createdAt.toMillis() : 0,
        }))
        .sort((a, b) => b.sortMs - a.sortMs)
        .map((entry) => entry.record);
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeAllOrdersAdmin(
  onData: (orders: TakeAwayOrderRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'orders';
  const q = query(collection(db, path), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({
          record: mapOrderDoc(d.id, d.data()),
          sortMs: d.data().updatedAt instanceof Timestamp ? d.data().updatedAt.toMillis() : 0,
        }))
        .sort((a, b) => b.sortMs - a.sortMs)
        .map((entry) => entry.record);
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeCustomerReservations(
  uid: string,
  onData: (reservations: ReservationRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'reservations';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({
          record: mapReservationDoc(d.id, d.data()),
          sortMs: d.data().createdAt instanceof Timestamp ? d.data().createdAt.toMillis() : 0,
        }))
        .sort((a, b) => b.sortMs - a.sortMs)
        .map((entry) => entry.record);
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeAllReservationsAdmin(
  onData: (reservations: ReservationRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'reservations';
  const q = query(collection(db, path), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({
          record: mapReservationDoc(d.id, d.data()),
          sortMs: d.data().createdAt instanceof Timestamp ? d.data().createdAt.toMillis() : 0,
        }))
        .sort((a, b) => b.sortMs - a.sortMs)
        .map((entry) => entry.record);
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeAdminNotifications(
  onData: (notifications: AdminNotificationRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'adminNotifications';
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => ({
          record: mapNotificationDoc(d.id, d.data()),
          sortMs: d.data().createdAt instanceof Timestamp ? d.data().createdAt.toMillis() : 0,
        }))
        .sort((a, b) => b.sortMs - a.sortMs)
        .map((entry) => entry.record);
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export interface CreateOrderInput {
  ownerId: string;
  customerName: string;
  phone: string;
  pickupTime: string;
  notes: string;
  items: { name: string; quantity: number; price: number }[];
  subtotal: number;
  gst: number;
  packaging: number;
  total: number;
  paymentMethod: PaymentMethod;
}

export async function createOrderInDb(input: CreateOrderInput): Promise<TakeAwayOrderRecord> {
  const orderId = `SA-${Math.floor(100000 + Math.random() * 899999)}`;
  const path = `orders/${orderId}`;
  const safeName = input.customerName.trim().slice(0, 100);
  const safePhone = input.phone.trim().slice(0, 20);
  const safePickup = input.pickupTime.trim().slice(0, 40);
  const safeNotes = input.notes.trim().slice(0, 300);
  const boundedItems = input.items.slice(0, 40).map((i) => ({
    name: String(i.name).slice(0, 120),
    quantity: Math.max(1, Math.min(99, Math.round(Number(i.quantity)))),
    price: Math.max(0, Number(i.price)),
  }));
  const paymentStatus: PaymentStatus =
    input.paymentMethod === 'Online Payment' ? 'Paid' : 'Pending';

  try {
    await setDoc(doc(db, 'orders', orderId), {
      orderId,
      ownerId: input.ownerId,
      customerName: safeName,
      phone: safePhone,
      pickupTime: safePickup,
      notes: safeNotes,
      items: boundedItems,
      subtotal: input.subtotal,
      gst: input.gst,
      packaging: input.packaging,
      total: input.total,
      paymentMethod: input.paymentMethod,
      paymentStatus,
      refundStatus: 'None',
      status: 'Placed',
      cancellationReason: '',
      cancellationNote: '',
      cancelledAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: orderId,
    ownerId: input.ownerId,
    customerName: safeName,
    phone: safePhone,
    pickupTime: safePickup,
    notes: safeNotes,
    items: boundedItems,
    subtotal: input.subtotal,
    gst: input.gst,
    packaging: input.packaging,
    total: input.total,
    paymentMethod: input.paymentMethod,
    paymentStatus,
    refundStatus: 'None',
    status: 'Placed',
    cancellationReason: '',
    cancellationNote: '',
    cancelledAt: null,
    createdAt: new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
  };
}

export async function createReservationInDb(
  ownerId: string,
  record: Omit<ReservationRecord, 'id' | 'ownerId' | 'status' | 'createdAt'>,
): Promise<ReservationRecord> {
  const reservationId = `TBL-${Math.floor(100000 + Math.random() * 899999)}`;
  const path = `reservations/${reservationId}`;
  const safeName = record.guestName.trim().slice(0, 100);
  const safePhone = record.phone.trim().slice(0, 20);
  const safeNotes = record.notes.trim().slice(0, 300);
  const boundedGuests = Math.min(50, Math.max(1, Math.round(record.guests)));
  const boundedPreOrder = record.preOrderItems.slice(0, 40).map((i) => ({
    name: String(i.name).slice(0, 120),
    quantity: Math.max(1, Math.min(99, Math.round(Number(i.quantity)))),
    price: Math.max(0, Number(i.price)),
  }));

  try {
    await setDoc(doc(db, 'reservations', reservationId), {
      reservationId,
      ownerId,
      guestName: safeName,
      phone: safePhone,
      date: record.date,
      timeSlot: record.timeSlot,
      guests: boundedGuests,
      seating: record.seating,
      notes: safeNotes,
      preOrderItems: boundedPreOrder,
      preOrderTotal: record.preOrderTotal,
      status: 'Confirmed',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: reservationId,
    ownerId,
    guestName: safeName,
    phone: safePhone,
    date: record.date,
    timeSlot: record.timeSlot,
    guests: boundedGuests,
    seating: record.seating,
    notes: safeNotes,
    preOrderItems: boundedPreOrder,
    preOrderTotal: record.preOrderTotal,
    status: 'Confirmed',
    createdAt: new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
  };
}

export async function cancelReservationInDb(reservationId: string): Promise<void> {
  const path = `reservations/${reservationId}`;
  try {
    await updateDoc(doc(db, 'reservations', reservationId), {
      status: 'Cancelled',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CancelOrderResult {
  refundStatus: RefundStatus;
  paymentStatus: PaymentStatus;
  cancelledAtText: string;
}

/**
 * Atomically cancels a customer order inside a Firestore transaction:
 * 1. Verifies the order exists and is strictly in 'Placed' or 'Confirmed' state.
 * 2. Prevents duplicate cancellation requests at both transaction and rule levels.
 * 3. Initiates refund ('Pending') only for paid 'Online Payment' orders; sets 'None' for COD.
 * 4. Creates the admin notification document atomically with exact parity.
 */
export async function cancelOrderAtomically(
  orderId: string,
  ownerId: string,
  reason: CancellationReason,
  note: string,
): Promise<CancelOrderResult> {
  const orderRef = doc(db, 'orders', orderId);
  const notifRef = doc(db, 'adminNotifications', orderId);
  const safeNote = note.trim().slice(0, 250);

  try {
    const result = await runTransaction(db, async (tx) => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) {
        throw new Error('Order not found.');
      }

      const current = orderSnap.data();
      if (current.ownerId !== ownerId) {
        throw new Error('You do not have permission to cancel this order.');
      }

      if (current.status === 'Cancelled') {
        throw new Error('This order has already been cancelled.');
      }

      if (current.status !== 'Placed' && current.status !== 'Confirmed') {
        throw new Error(
          `Cannot cancel — your order is already "${current.status}". Cancellations are allowed only before preparation starts.`,
        );
      }

      const isOnlinePaid =
        current.paymentMethod === 'Online Payment' && current.paymentStatus === 'Paid';

      const nextPaymentStatus: PaymentStatus = isOnlinePaid ? 'Refund Initiated' : 'Void';
      const nextRefundStatus: RefundStatus = isOnlinePaid ? 'Pending' : 'None';

      tx.update(orderRef, {
        status: 'Cancelled',
        cancellationReason: reason,
        cancellationNote: safeNote,
        cancelledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        paymentStatus: nextPaymentStatus,
        refundStatus: nextRefundStatus,
      });

      tx.set(notifRef, {
        orderId,
        ownerId,
        type: 'order_cancelled',
        customerName: String(current.customerName),
        phone: String(current.phone),
        cancellationReason: reason,
        cancellationNote: safeNote,
        paymentMethod: current.paymentMethod,
        refundStatus: nextRefundStatus,
        total: Number(current.total),
        read: false,
        createdAt: serverTimestamp(),
      });

      return {
        refundStatus: nextRefundStatus,
        paymentStatus: nextPaymentStatus,
        cancelledAtText: new Date().toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        }),
      };
    });

    return result;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('already been cancelled') ||
        error.message.includes('Cannot cancel') ||
        error.message.includes('Order not found') ||
        error.message.includes('already recorded') ||
        error.message.includes('permission to cancel'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function adminUpdateOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateRefundStatus(
  orderId: string,
  nextRefundStatus: RefundStatus,
): Promise<void> {
  const path = `orders/${orderId}`;
  const nextPaymentStatus: PaymentStatus =
    nextRefundStatus === 'Refunded'
      ? 'Refunded'
      : nextRefundStatus === 'None'
        ? 'Void'
        : 'Refund Initiated';

  try {
    await updateDoc(doc(db, 'orders', orderId), {
      refundStatus: nextRefundStatus,
      paymentStatus: nextPaymentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `adminNotifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'adminNotifications', notificationId), {
      read: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
