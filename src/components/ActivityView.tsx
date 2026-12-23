import { useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  LogIn,
  ShoppingBag,
  Trash2,
  XCircle,
} from 'lucide-react';
import { formatINR } from '../data/menu';
import { canCustomerCancelOrder } from '../lib/orderService';
import {
  CancellationReason,
  OrderStatus,
  RefundStatus,
  ReservationCancellationReason,
  ReservationRecord,
  ServiceMode,
  TakeAwayOrderRecord,
} from '../types';
import { CancelOrderModal } from './CancelOrderModal';
import { CancelReservationModal } from './CancelReservationModal';

interface ActivityViewProps {
  isAuthenticated: boolean;
  authReady: boolean;
  reservations: ReservationRecord[];
  orders: TakeAwayOrderRecord[];
  onBackHome: () => void;
  onSignIn: () => void;
  onExploreMode: (mode: ServiceMode) => void;
  onCancelOrder: (
    orderId: string,
    reason: CancellationReason,
    note: string,
  ) => Promise<{ refundStatus: RefundStatus }>;
  onCancelReservation: (id: string, reason: ReservationCancellationReason) => Promise<void>;
}

const TRACK_STEPS: OrderStatus[] = ['Placed', 'Confirmed', 'Preparing', 'Ready', 'Completed'];

function getStatusPillClass(status: OrderStatus): string {
  switch (status) {
    case 'Placed':
      return 'bg-[#FDF4E0] text-[#7A5915]';
    case 'Confirmed':
      return 'bg-[#E8F0FA] text-[#2B4E7C]';
    case 'Preparing':
      return 'bg-[#FCEFE4] text-[#8C4A1A]';
    case 'Ready':
      return 'bg-[#E7F5EA] text-[#246334]';
    case 'Completed':
      return 'bg-[#ECE0CB] text-[#3B2214]';
    case 'Cancelled':
      return 'bg-[#FDECEA] text-[#8C2D22]';
  }
}

function getRefundPillClass(status: RefundStatus): string {
  switch (status) {
    case 'Pending':
      return 'bg-[#FDF4E0] text-[#7A5915]';
    case 'Processing':
      return 'bg-[#E8F0FA] text-[#2B4E7C]';
    case 'Refunded':
      return 'bg-[#E7F5EA] text-[#246334]';
    case 'None':
      return 'bg-[#EFE4D0] text-[#6B5340]';
  }
}

export function ActivityView({
  isAuthenticated,
  authReady,
  reservations,
  orders,
  onBackHome,
  onSignIn,
  onExploreMode,
  onCancelOrder,
  onCancelReservation,
}: ActivityViewProps) {
  const [sectionTab, setSectionTab] = useState<'active' | 'history' | 'reservations'>('active');
  const [targetOrder, setTargetOrder] = useState<TakeAwayOrderRecord | null>(null);
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [targetReservation, setTargetReservation] = useState<ReservationRecord | null>(null);
  const [resCancelSubmitting, setResCancelSubmitting] = useState(false);
  const [resCancelError, setResCancelError] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const activeOrders = orders.filter(
    (o) => o.status !== 'Cancelled' && o.status !== 'Completed',
  );
  const orderHistory = orders.filter(
    (o) => o.status === 'Cancelled' || o.status === 'Completed',
  );

  const handleConfirmCancel = async (reason: CancellationReason, note: string) => {
    if (!targetOrder || cancelSubmitting) return;
    setCancelSubmitting(true);
    setCancelError('');
    setFeedback(null);

    try {
      const result = await onCancelOrder(targetOrder.id, reason, note);
      const refundMsg =
        result.refundStatus === 'Pending'
          ? ' Online refund has been initiated with status Pending.'
          : ' No refund required for Cash on Delivery.';

      setFeedback({
        type: 'success',
        text: `Order ${targetOrder.id} has been cancelled and moved to Order History. The restaurant admin has been notified.${refundMsg}`,
      });
      setTargetOrder(null);
      setSectionTab('history');
    } catch (error) {
      setCancelError(
        error instanceof Error
          ? error.message
          : 'Unable to cancel this order right now. Please try again.',
      );
    } finally {
      setCancelSubmitting(false);
    }
  };

  const handleConfirmCancelReservation = async (reason: ReservationCancellationReason) => {
    if (!targetReservation || resCancelSubmitting) return;
    setResCancelSubmitting(true);
    setResCancelError('');
    setFeedback(null);
    try {
      await onCancelReservation(targetReservation.id, reason);
      setFeedback({
        type: 'success',
        text: `Reservation ${targetReservation.id} has been cancelled. The restaurant admin has been notified.`,
      });
      setTargetReservation(null);
    } catch (error) {
      setResCancelError(
        error instanceof Error ? error.message : 'Unable to cancel reservation.',
      );
    } finally {
      setResCancelSubmitting(false);
    }
  };

  return (
    <div className="animate-sa-fade-up max-w-[1140px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFFDF8] hover:bg-[#ECE0CB] text-[#3B2214] text-sm font-medium card-luxury-shadow transition-colors cursor-pointer mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Home</span>
      </button>

      <div className="pb-6 mb-8 border-b border-[#E5D4B3]">
        <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#8C6825] mb-2">
          Order Tracking & History
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#26150B]">
          My Orders & Reservations
        </h1>
        <p className="mt-2 text-sm text-[#6B5340]">
          Orders can be cancelled before preparation starts. Online payments are refunded automatically as Pending → Processing → Refunded.
        </p>
      </div>

      {!authReady ? (
        <div className="rounded-[24px] bg-[#FFFDF8] card-luxury-shadow px-6 py-14 text-center text-sm text-[#6B5340]">
          Loading your account...
        </div>
      ) : !isAuthenticated ? (
        <div className="rounded-[24px] bg-[#FFFDF8] card-luxury-shadow px-6 py-16 text-center">
          <LogIn className="w-10 h-10 text-[#8C6825] mx-auto mb-4" strokeWidth={1.75} />
          <h2 className="font-serif text-2xl font-bold text-[#26150B]">
            Sign in to view your orders
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-[#6B5340] max-w-md mx-auto leading-relaxed">
            Sign in with Google to securely track active orders, cancel eligible orders, check refund statuses, and view your order history.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-7 inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-semibold transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign in with Google</span>
          </button>
        </div>
      ) : (
        <>
          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`mb-7 rounded-2xl px-5 py-4 text-sm font-medium flex items-start gap-3 ${
                feedback.type === 'success'
                  ? 'bg-[#E7F5EA] text-[#246334] border border-[#B8DFC2]'
                  : 'bg-[#FDECEA] text-[#8C2D22] border border-[#E5B8B2]'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Segmented Section Tabs */}
          <div
            role="tablist"
            aria-label="My Orders sections"
            className="inline-flex flex-wrap items-center p-1 rounded-xl bg-[#ECE0CB] mb-8"
          >
            {(
              [
                { id: 'active', label: `Active Orders (${activeOrders.length})` },
                { id: 'history', label: `Order History (${orderHistory.length})` },
                { id: 'reservations', label: `Reservations (${reservations.length})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                role="tab"
                aria-selected={sectionTab === item.id}
                type="button"
                onClick={() => setSectionTab(item.id)}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  sectionTab === item.id
                    ? 'bg-[#26150B] text-[#E9C878]'
                    : 'text-[#6B5340] hover:text-[#26150B]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* ACTIVE ORDERS */}
          {sectionTab === 'active' && (
            <section aria-label="Active orders">
              {activeOrders.length === 0 ? (
                <div className="rounded-[24px] bg-[#FFFDF8] card-luxury-shadow px-6 py-14 text-center">
                  <h2 className="font-serif text-2xl font-bold text-[#26150B]">
                    No active orders right now
                  </h2>
                  <p className="mt-2 text-sm text-[#6B5340] max-w-md mx-auto">
                    Place a takeaway order to track live preparation status here.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => onExploreMode('take-away')}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Order Take Away</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onExploreMode('dine-in')}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#26150B] hover:bg-[#3B2214] text-[#E9C878] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <CalendarDays className="w-4 h-4" />
                      <span>Reserve Dine In</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {activeOrders.map((order) => {
                    const cancellable = canCustomerCancelOrder(order.status);
                    const stepIdx = TRACK_STEPS.indexOf(order.status);

                    return (
                      <article
                        key={order.id}
                        className="rounded-[22px] bg-[#FFFDF8] card-luxury-shadow p-5 sm:p-6 flex flex-col gap-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-[#8C6825] tabular-nums">
                              {order.id}
                            </p>
                            <h3 className="font-serif text-xl font-bold text-[#26150B] mt-0.5">
                              {order.customerName}
                            </h3>
                            <p className="text-xs text-[#6B5340] mt-1 tabular-nums">
                              Pickup: {order.pickupTime} · Placed {order.createdAt}
                            </p>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-md text-xs font-semibold ${getStatusPillClass(
                              order.status,
                            )}`}
                          >
                            {order.status}
                          </span>
                        </div>

                        {/* Simple Horizontal Order Progress Bar */}
                        <div className="grid grid-cols-5 gap-1.5" aria-label="Order progress">
                          {TRACK_STEPS.map((step, i) => (
                            <div key={step} className="space-y-1">
                              <div
                                className={`h-1.5 rounded-full ${
                                  i <= stepIdx ? 'bg-[#D9AC54]' : 'bg-[#ECE0CB]'
                                }`}
                              />
                              <p
                                className={`text-[10px] truncate ${
                                  i <= stepIdx
                                    ? 'font-semibold text-[#26150B]'
                                    : 'text-[#9A846E]'
                                }`}
                              >
                                {step}
                              </p>
                            </div>
                          ))}
                        </div>

                        {/* Items */}
                        <div className="rounded-xl bg-[#F6EEDF] p-4 space-y-1.5 text-sm">
                          {order.items.map((item) => (
                            <div key={item.name} className="flex justify-between text-[#3B2214]">
                              <span>
                                {item.name}{' '}
                                <span className="text-[#6B5340] tabular-nums">
                                  × {item.quantity}
                                </span>
                              </span>
                              <span className="font-medium tabular-nums">
                                {formatINR(item.price * item.quantity)}
                              </span>
                            </div>
                          ))}
                          <div className="pt-2 mt-1 border-t border-[#E5D4B3] flex justify-between text-base font-bold text-[#26150B]">
                            <span>Total</span>
                            <span className="tabular-nums">{formatINR(order.total)}</span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                          <p className="text-xs text-[#6B5340]">
                            Payment:{' '}
                            <strong className="text-[#26150B]">{order.paymentMethod}</strong> ·{' '}
                            {order.paymentStatus}
                          </p>

                          {cancellable ? (
                            <button
                              type="button"
                              onClick={() => {
                                setCancelError('');
                                setTargetOrder(order);
                              }}
                              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full border border-[#9B3B2E] text-[#9B3B2E] hover:bg-[#9B3B2E] hover:text-[#FFFDF8] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>Cancel Order</span>
                            </button>
                          ) : (
                            <span className="text-xs font-medium text-[#8C4A1A]">
                              Preparation started — cancellation closed
                            </span>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* ORDER HISTORY (Cancelled & Completed) */}
          {sectionTab === 'history' && (
            <section aria-label="Order history">
              {orderHistory.length === 0 ? (
                <div className="rounded-[24px] bg-[#FFFDF8] card-luxury-shadow px-6 py-14 text-center text-sm text-[#6B5340]">
                  Your completed and cancelled orders will appear here.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {orderHistory.map((order) => (
                    <article
                      key={order.id}
                      className="rounded-[22px] bg-[#FFFDF8] card-luxury-shadow p-5 sm:p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-bold text-[#8C6825] tabular-nums">
                            {order.id}
                          </p>
                          <h3 className="font-serif text-xl font-bold text-[#26150B] mt-0.5">
                            {order.customerName}
                          </h3>
                          <p className="text-xs text-[#6B5340] tabular-nums mt-0.5">
                            Ordered {order.createdAt}
                          </p>
                        </div>

                        <span
                          className={`px-3 py-1 rounded-md text-xs font-semibold ${getStatusPillClass(
                            order.status,
                          )}`}
                        >
                          {order.status}
                        </span>
                      </div>

                      <div className="rounded-xl bg-[#F6EEDF] p-4 space-y-1.5 text-sm">
                        {order.items.map((item) => (
                          <div key={item.name} className="flex justify-between text-[#3B2214]">
                            <span>
                              {item.name}{' '}
                              <span className="text-[#6B5340] tabular-nums">
                                × {item.quantity}
                              </span>
                            </span>
                            <span className="font-medium tabular-nums">
                              {formatINR(item.price * item.quantity)}
                            </span>
                          </div>
                        ))}
                        <div className="pt-2 mt-1 border-t border-[#E5D4B3] flex justify-between font-bold text-[#26150B]">
                          <span>Total</span>
                          <span className="tabular-nums">{formatINR(order.total)}</span>
                        </div>
                      </div>

                      {order.status === 'Cancelled' && (
                        <div className="rounded-xl border border-[#E5B8B2] bg-[#FDECEA]/60 p-4 space-y-2 text-xs text-[#3B2214]">
                          <p className="flex items-center gap-1.5 font-semibold text-[#8C2D22] tabular-nums">
                            <Clock className="w-3.5 h-3.5" />
                            Cancelled on {order.cancelledAt || order.updatedAt || order.createdAt}
                          </p>
                          <p>
                            Reason: <strong>{order.cancellationReason || 'Not specified'}</strong>
                            {order.cancellationNote ? ` — ${order.cancellationNote}` : ''}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span>
                              Payment: <strong>{order.paymentMethod}</strong> ({order.paymentStatus})
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md font-semibold ${getRefundPillClass(
                                order.refundStatus,
                              )}`}
                            >
                              {order.refundStatus === 'None'
                                ? 'No Refund (COD)'
                                : `Refund: ${order.refundStatus}`}
                            </span>
                          </div>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* RESERVATIONS */}
          {sectionTab === 'reservations' && (
            <section aria-label="Dine-in table reservations">
              {reservations.length === 0 ? (
                <div className="rounded-[24px] bg-[#FFFDF8] card-luxury-shadow px-6 py-14 text-center text-sm text-[#6B5340]">
                  No dine-in reservations saved yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {reservations.map((res) => (
                    <article
                      key={res.id}
                      className="rounded-[20px] bg-[#FFFDF8] card-luxury-shadow p-6 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-3 text-xs mb-2">
                          <span className="font-semibold text-[#8C6825] tabular-nums">
                            {res.id}
                          </span>
                          <span
                            className={`font-semibold ${
                              res.status === 'Cancelled' ? 'text-[#8C2D22]' : 'text-[#246334]'
                            }`}
                          >
                            {res.status}
                          </span>
                        </div>
                        <h3 className="font-serif text-xl font-bold text-[#26150B]">
                          {res.guestName}
                        </h3>
                        <p className="mt-1 text-sm text-[#6B5340] tabular-nums">
                          {res.date} · {res.timeSlot} · {res.guests}{' '}
                          {res.guests === 1 ? 'Guest' : 'Guests'} · {res.seating}
                        </p>
                        <p className="mt-1 text-xs text-[#8C7259] tabular-nums">{res.phone}</p>
                        {res.preOrderItems.length > 0 && (
                          <div className="mt-4 pt-3 border-t border-[#EFE4D0] text-xs text-[#3B2214]">
                            <p className="font-semibold mb-1">
                              Pre-Order Attached ({formatINR(res.preOrderTotal)})
                            </p>
                            <p className="text-[#6B5340] leading-relaxed">
                              {res.preOrderItems
                                .map((i) => `${i.name} × ${i.quantity}`)
                                .join(', ')}
                            </p>
                          </div>
                        )}
                        {res.status === 'Cancelled' && (
                          <div className="mt-4 rounded-xl border border-[#E5B8B2] bg-[#FDECEA]/60 p-3.5 space-y-1 text-xs text-[#3B2214]">
                            <p className="flex items-center gap-1.5 font-semibold text-[#8C2D22] tabular-nums">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              Cancelled on {res.cancelledAt || res.updatedAt || res.createdAt}
                            </p>
                            {res.cancellationReason && (
                              <p>
                                Reason: <strong>{res.cancellationReason}</strong>
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-[#F2E8D6] flex items-center justify-between">
                        <span className="text-xs text-[#8C7259]">Booked {res.createdAt}</span>
                        {res.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => {
                              setResCancelError('');
                              setTargetReservation(res);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#9B3B2E] hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* Confirmation Popup Modal */}
      <CancelOrderModal
        order={targetOrder}
        submitting={cancelSubmitting}
        errorMessage={cancelError}
        onKeepOrder={() => {
          setTargetOrder(null);
          setCancelError('');
        }}
        onConfirmCancel={handleConfirmCancel}
      />

      {/* Reservation Cancellation Popup Modal */}
      <CancelReservationModal
        reservation={targetReservation}
        submitting={resCancelSubmitting}
        errorMessage={resCancelError}
        onKeepReservation={() => {
          setTargetReservation(null);
          setResCancelError('');
        }}
        onConfirmCancel={handleConfirmCancelReservation}
      />
    </div>
  );
}
