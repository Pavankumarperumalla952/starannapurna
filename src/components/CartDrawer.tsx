import { useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  LogIn,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { formatINR } from '../data/menu';
import { CartEntry, PaymentMethod, ServiceMode, TakeAwayOrderRecord } from '../types';

interface CartDrawerProps {
  open: boolean;
  mode: ServiceMode;
  cart: Record<string, CartEntry>;
  pickupTime: string;
  isAuthenticated: boolean;
  cartNotice?: string;
  onPickupTimeChange: (time: string) => void;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onUpdateQuantity: (itemId: string, delta: number) => void;
  onClearCart: () => void;
  onProceedToReserve: () => void;
  onPlaceTakeAwayOrder: (input: {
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
  }) => Promise<TakeAwayOrderRecord>;
}

const PICKUP_SLOTS = ['ASAP · 20 min', '30 min', '45 min', '60 min'];

export function CartDrawer({
  open,
  mode,
  cart,
  pickupTime,
  isAuthenticated,
  cartNotice,
  onPickupTimeChange,
  onClose,
  onSignIn,
  onUpdateQuantity,
  onClearCart,
  onProceedToReserve,
  onPlaceTakeAwayOrder,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<TakeAwayOrderRecord | null>(null);

  if (!open) return null;

  const isDineIn = mode === 'dine-in';
  const entries = Object.values(cart);
  const subtotal = entries.reduce((sum, e) => sum + e.item.price * e.quantity, 0);
  const gst = Math.round(subtotal * 0.05);
  const packaging = isDineIn ? 0 : entries.length > 0 ? 40 : 0;
  const total = subtotal + gst + packaging;

  const handleClose = () => {
    if (submitting) return;
    setConfirmedOrder(null);
    setFormError('');
    onClose();
  };

  const handleTakeAwaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (entries.length === 0) {
      setFormError('Your order bag is empty. Please add an available dish first.');
      return;
    }
    if (!isAuthenticated) {
      setFormError('Please sign in with Google to place and track your order securely.');
      return;
    }
    if (!customerName.trim()) {
      setFormError('Please enter your name for pickup.');
      return;
    }
    if (phone.trim().length < 7) {
      setFormError('Please enter a valid contact number.');
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      const order = await onPlaceTakeAwayOrder({
        customerName: customerName.trim(),
        phone: phone.trim(),
        pickupTime,
        notes: notes.trim(),
        paymentMethod,
        items: entries.map((e) => ({
          name: e.item.name,
          quantity: e.quantity,
          price: e.item.price,
        })),
        subtotal,
        gst,
        packaging,
        total,
      });

      setConfirmedOrder(order);
      setCustomerName('');
      setPhone('');
      setNotes('');
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Could not place your order. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={isDineIn ? 'Dine-In Table Pre-Order List' : 'Take Away Order Bag'}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[#1A0E07]/60 backdrop-blur-[2px]"
        onClick={handleClose}
      />

      {/* Drawer Panel */}
      <div className="relative z-10 w-full max-w-md bg-[#FFFDF8] h-full flex flex-col shadow-2xl animate-sa-slide-in">
        {/* Header */}
        <div className="px-6 py-5 bg-[#26150B] text-[#FFFDF8] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#E9C878]">
              {isDineIn ? 'Reserve Dine In' : 'Take Away'}
            </p>
            <h2 className="font-serif text-xl font-bold leading-tight mt-0.5">
              {isDineIn ? 'Your Table Pre-Order' : 'Your Order Bag'}
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={handleClose}
            aria-label="Close bag"
            className="p-2 rounded-full text-[#F6EEDF]/80 hover:text-[#FFFDF8] hover:bg-[#3B2214] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Menu Sync Notice */}
        {cartNotice && !confirmedOrder && (
          <div
            role="status"
            className="mx-6 mt-4 rounded-xl bg-[#FDF4E0] border border-[#E5D4B3] px-4 py-2.5 text-xs font-medium text-[#7A5915]"
          >
            {cartNotice}
          </div>
        )}

        {/* Confirmed Order Receipt */}
        {confirmedOrder ? (
          <div className="flex-1 overflow-y-auto px-6 py-8 flex flex-col items-center text-center">
            <CheckCircle2 className="w-12 h-12 text-[#2E7D32] mb-4" strokeWidth={1.75} />
            <h3 className="font-serif text-2xl font-bold text-[#26150B]">Order Confirmed</h3>
            <p className="mt-1.5 text-sm text-[#6B5340]">
              Order <span className="font-bold text-[#26150B] tabular-nums">{confirmedOrder.id}</span> · Ready in{' '}
              <span className="font-semibold text-[#26150B]">{confirmedOrder.pickupTime}</span>
            </p>

            <div className="w-full mt-6 text-left rounded-2xl bg-[#F6EEDF] p-5">
              <div className="flex justify-between text-xs text-[#6B5340] pb-3 border-b border-[#E5D4B3]">
                <span>{confirmedOrder.customerName}</span>
                <span className="tabular-nums">{confirmedOrder.phone}</span>
              </div>
              <div className="divide-y divide-[#E5D4B3]/70 my-2">
                {confirmedOrder.items.map((item) => (
                  <div key={item.name} className="flex justify-between py-2 text-sm text-[#26150B]">
                    <span>
                      {item.name} <span className="text-[#6B5340] tabular-nums">× {item.quantity}</span>
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-3 mt-2 border-t border-[#E5D4B3] space-y-1 text-xs text-[#6B5340]">
                <div className="flex justify-between">
                  <span>Payment Method</span>
                  <span className="font-semibold text-[#26150B]">
                    {confirmedOrder.paymentMethod}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Payment Status</span>
                  <span className="font-semibold text-[#26150B]">
                    {confirmedOrder.paymentStatus}
                  </span>
                </div>
              </div>
              <div className="pt-3 mt-2 border-t border-[#E5D4B3] flex justify-between text-base font-bold text-[#26150B]">
                <span>Total</span>
                <span className="tabular-nums">{formatINR(confirmedOrder.total)}</span>
              </div>
            </div>

            <p className="mt-4 text-xs text-[#6B5340]">
              You can track or cancel this order in <strong>My Orders</strong> before preparation begins.
            </p>

            <button
              type="button"
              onClick={handleClose}
              className="mt-6 w-full py-3 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-semibold transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : entries.length === 0 ? (
          <div className="flex-1 px-6 py-12 flex flex-col items-center justify-center text-center">
            <ShoppingBag className="w-10 h-10 text-[#C9B396] mb-4" strokeWidth={1.5} />
            <h3 className="font-serif text-xl font-bold text-[#26150B]">
              {isDineIn ? 'Your table list is empty' : 'Your takeaway bag is empty'}
            </h3>
            <p className="mt-2 text-sm text-[#6B5340] max-w-xs leading-relaxed">
              {isDineIn
                ? 'Add dishes you would like served upon arrival, or proceed directly to book a table.'
                : 'Explore our starters, tandoori, breads, curries, rice, and biryanis to build your takeaway order.'}
            </p>
            {isDineIn ? (
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onProceedToReserve();
                }}
                className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-semibold transition-colors cursor-pointer"
              >
                <CalendarDays className="w-4 h-4" />
                <span>Book a Table Without Pre-Order</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleClose}
                className="mt-6 px-6 py-2.5 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-semibold transition-colors cursor-pointer"
              >
                Browse Menu
              </button>
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto flex flex-col">
            {/* Items List */}
            <div className="px-6 py-4 divide-y divide-[#EFE4D0]">
              <div className="flex items-center justify-between pb-3">
                <span className="text-xs font-semibold text-[#6B5340] tabular-nums">
                  {entries.reduce((s, e) => s + e.quantity, 0)} Selected Items
                </span>
                <button
                  type="button"
                  onClick={onClearCart}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#9B3B2E] hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear All
                </button>
              </div>

              {entries.map(({ item, quantity }) => (
                <div key={item.id} className="py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <h4 className="font-serif text-[15px] font-bold text-[#26150B] truncate">
                      {item.name}
                    </h4>
                    <p className="text-xs text-[#6B5340] mt-0.5 tabular-nums">
                      {formatINR(item.price)} each
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="inline-flex items-center rounded-full bg-[#F6EEDF] border border-[#E5D4B3]">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        aria-label={`Remove one ${item.name}`}
                        className="px-2.5 py-1.5 text-[#3B2214] hover:text-[#26150B] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="min-w-[22px] text-center text-xs font-bold text-[#26150B] tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, 1)}
                        aria-label={`Add one ${item.name}`}
                        className="px-2.5 py-1.5 text-[#3B2214] hover:text-[#26150B] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="min-w-[58px] text-right text-sm font-bold text-[#26150B] tabular-nums">
                      {formatINR(item.price * quantity)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Bill Summary */}
            <div className="mx-6 p-4 rounded-2xl bg-[#F6EEDF] text-sm space-y-2 mb-5">
              <div className="flex justify-between text-[#6B5340]">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#26150B]">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6B5340]">
                <span>GST (5%)</span>
                <span className="tabular-nums font-medium text-[#26150B]">{formatINR(gst)}</span>
              </div>
              {!isDineIn && (
                <div className="flex justify-between text-[#6B5340]">
                  <span>Hot-Seal Packaging</span>
                  <span className="tabular-nums font-medium text-[#26150B]">{formatINR(packaging)}</span>
                </div>
              )}
              <div className="pt-2.5 mt-1 border-t border-[#E5D4B3] flex justify-between text-base font-bold text-[#26150B]">
                <span>Estimated Total</span>
                <span className="tabular-nums">{formatINR(total)}</span>
              </div>
            </div>

            {/* Action Area: Dine-In vs Take Away */}
            {isDineIn ? (
              <div className="mt-auto px-6 pb-6">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onProceedToReserve();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <CalendarDays className="w-4 h-4" />
                  <span>Confirm Table Reservation</span>
                </button>
                <p className="mt-2.5 text-center text-xs text-[#6B5340]">
                  Your selected dishes will be attached to your reservation.
                </p>
              </div>
            ) : (
              <form onSubmit={handleTakeAwaySubmit} className="mt-auto px-6 pb-6 space-y-3.5">
                {!isAuthenticated && (
                  <div className="rounded-xl bg-[#FDF4E0] border border-[#E5D4B3] px-4 py-3 text-xs text-[#3B2214] flex items-center justify-between gap-3">
                    <span>Sign in to save & track your order.</span>
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#26150B] text-[#E9C878] font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <LogIn className="w-3 h-3" />
                      Sign In
                    </button>
                  </div>
                )}

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#3B2214] mb-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#8C6825]" />
                    Pickup Time
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PICKUP_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => onPickupTimeChange(slot)}
                        className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          pickupTime === slot
                            ? 'bg-[#26150B] text-[#E9C878]'
                            : 'bg-[#F6EEDF] text-[#6B5340] hover:bg-[#ECE0CB]'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Payment Method Selection */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-[#3B2214] mb-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-[#8C6825]" />
                    Payment Method
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Cash on Delivery', 'Online Payment'] as const).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`py-2.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          paymentMethod === method
                            ? 'bg-[#D9AC54] text-[#26150B]'
                            : 'bg-[#F6EEDF] text-[#6B5340] hover:bg-[#ECE0CB]'
                        }`}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#6B5340] leading-snug">
                    {paymentMethod === 'Online Payment'
                      ? 'Demo payment record: cancellations before preparation automatically mark refund status as Pending → Processing → Refunded.'
                      : 'Pay at counter/delivery. Cancelling a COD order does not trigger any refund.'}
                  </p>
                </div>

                <div>
                  <label htmlFor="ta-name" className="block text-xs font-semibold text-[#3B2214] mb-1">
                    Your Name
                  </label>
                  <input
                    id="ta-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Rajesh Reddy"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#E5D4B3] text-sm text-[#26150B] focus:outline-none focus:ring-2 focus:ring-[#D9AC54]"
                  />
                </div>

                <div>
                  <label htmlFor="ta-phone" className="block text-xs font-semibold text-[#3B2214] mb-1">
                    Phone Number
                  </label>
                  <input
                    id="ta-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 086939 35656"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#E5D4B3] text-sm text-[#26150B] focus:outline-none focus:ring-2 focus:ring-[#D9AC54]"
                  />
                </div>

                <div>
                  <label htmlFor="ta-notes" className="block text-xs font-semibold text-[#3B2214] mb-1">
                    Spice / Packing Note (optional)
                  </label>
                  <input
                    id="ta-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Extra raita, medium spice..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#E5D4B3] text-sm text-[#26150B] focus:outline-none focus:ring-2 focus:ring-[#D9AC54]"
                  />
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-[#9B3B2E]">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? 'Placing Order...'
                    : `Place Take Away Order · ${formatINR(total)}`}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
