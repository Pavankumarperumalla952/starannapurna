export type ServiceMode = 'dine-in' | 'take-away';

export type CategoryId =
  | 'starters'
  | 'tandoori'
  | 'breads'
  | 'fried-rice'
  | 'curries'
  | 'rice'
  | 'biryanis'
  | (string & {});

export type DietaryType = 'veg' | 'non-veg';
export type SpiceLevel = 'Mild' | 'Medium' | 'Spicy';

export type OrderStatus =
  | 'Placed'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready'
  | 'Completed'
  | 'Cancelled';

export type PaymentMethod = 'Cash on Delivery' | 'Online Payment';

export type PaymentStatus =
  | 'Pending'
  | 'Paid'
  | 'Refund Initiated'
  | 'Refunded'
  | 'Void';

export type RefundStatus = 'None' | 'Pending' | 'Processing' | 'Refunded';

export const CANCELLATION_REASONS = [
  'Ordered by mistake',
  'Changed my mind',
  'Wrong items selected',
  'Delivery taking too long',
  'Other',
] as const;

export type CancellationReason = (typeof CANCELLATION_REASONS)[number];

export const RESERVATION_CANCELLATION_REASONS = [
  'Change of plans',
  'Wrong date or time selected',
  'Booked by mistake',
  'Group size changed',
  'Other',
] as const;

export type ReservationCancellationReason =
  (typeof RESERVATION_CANCELLATION_REASONS)[number];

export interface MenuCategory {
  id: CategoryId;
  name: string;
  count: number;
  tagline: string;
  image: string;
  imageAlt: string;
  sortOrder?: number;
}

export interface MenuItem {
  id: string;
  categoryId: CategoryId;
  name: string;
  description: string;
  price: number;
  dietary: DietaryType;
  spice: SpiceLevel;
  signature?: boolean;
  available?: boolean;
  sortOrder?: number;
}

export interface CartEntry {
  item: MenuItem;
  quantity: number;
}

export interface OrderItemSnapshot {
  name: string;
  quantity: number;
  price: number;
}

export interface ReservationRecord {
  id: string;
  ownerId?: string;
  guestName: string;
  phone: string;
  date: string;
  timeSlot: string;
  guests: number;
  seating: 'Indoor AC' | 'Family Booth' | 'Private Dining' | 'Window Table';
  notes: string;
  preOrderItems: OrderItemSnapshot[];
  preOrderTotal: number;
  status: 'Confirmed' | 'Cancelled';
  cancellationReason?: string;
  cancelledAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface TakeAwayOrderRecord {
  id: string;
  ownerId?: string;
  customerName: string;
  phone: string;
  pickupTime: string;
  notes: string;
  items: OrderItemSnapshot[];
  subtotal: number;
  gst: number;
  packaging: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  refundStatus: RefundStatus;
  status: OrderStatus;
  cancellationReason: string;
  cancellationNote: string;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminNotificationRecord {
  id: string;
  orderId?: string;
  reservationId?: string;
  ownerId: string;
  type: 'order_cancelled' | 'reservation_cancelled';
  customerName: string;
  phone: string;
  cancellationReason: string;
  cancellationNote?: string;
  paymentMethod?: PaymentMethod;
  refundStatus?: RefundStatus;
  total?: number;
  date?: string;
  timeSlot?: string;
  guests?: number;
  read: boolean;
  createdAt: string;
}

export type AppView =
  | { page: 'home' }
  | { page: 'categories'; mode: ServiceMode }
  | { page: 'items'; mode: ServiceMode; categoryId: CategoryId }
  | { page: 'activity' };
