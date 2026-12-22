import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { formatINR } from '../data/menu';
import { CANCELLATION_REASONS, CancellationReason, TakeAwayOrderRecord } from '../types';

interface CancelOrderModalProps {
  order: TakeAwayOrderRecord | null;
  submitting: boolean;
  errorMessage: string;
  onKeepOrder: () => void;
  onConfirmCancel: (reason: CancellationReason, note: string) => void;
}

export function CancelOrderModal({
  order,
  submitting,
  errorMessage,
  onKeepOrder,
  onConfirmCancel,
}: CancelOrderModalProps) {
  const [reason, setReason] = useState<CancellationReason>('Ordered by mistake');
  const [note, setNote] = useState('');

  if (!order) return null;

  const isOnlinePaid = order.paymentMethod === 'Online Payment' && order.paymentStatus === 'Paid';

  const handleClose = () => {
    if (submitting) return;
    setNote('');
    setReason('Ordered by mistake');
    onKeepOrder();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    onConfirmCancel(reason, note);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-order-title"
    >
      <div
        className="absolute inset-0 bg-[#1A0E07]/65 backdrop-blur-[2px]"
        onClick={handleClose}
      />

      <div className="relative z-10 w-full max-w-md max-h-[92vh] overflow-y-auto rounded-[24px] bg-[#FFFDF8] shadow-2xl animate-sa-fade-up">
        {/* Header */}
        <div className="px-6 py-5 bg-[#26150B] text-[#FFFDF8] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#E9C878] shrink-0" />
            <div>
              <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#E9C878]">
                Order {order.id}
              </p>
              <h2 id="cancel-order-title" className="font-serif text-lg sm:text-xl font-bold leading-tight">
                Cancel Order
              </h2>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={handleClose}
            aria-label="Close cancellation popup"
            className="p-2 rounded-full text-[#F6EEDF]/80 hover:text-[#FFFDF8] hover:bg-[#3B2214] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-6 space-y-5">
          <div>
            <p className="font-serif text-lg font-bold text-[#26150B]">
              Are you sure you want to cancel this order?
            </p>
            <p className="mt-1.5 text-sm text-[#6B5340] leading-relaxed">
              Total: <strong className="text-[#26150B] tabular-nums">{formatINR(order.total)}</strong>
              <span aria-hidden="true" className="mx-2 text-[#C9B396]">·</span>
              {order.paymentMethod}
            </p>
          </div>

          {/* Refund Policy Notice */}
          <div className="rounded-xl bg-[#F6EEDF] px-4 py-3 text-xs text-[#3B2214] leading-relaxed">
            {isOnlinePaid ? (
              <span>
                <strong>Online Payment Refund:</strong> A refund of{' '}
                <strong className="tabular-nums">{formatINR(order.total)}</strong> will be initiated
                automatically with status <strong>Pending</strong>, then tracked through{' '}
                <strong>Processing</strong> and <strong>Refunded</strong>.
              </span>
            ) : (
              <span>
                <strong>Cash on Delivery:</strong> Cancelling this order voids the payable amount.
                No refund will be initiated.
              </span>
            )}
          </div>

          {/* Reason Selection */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-[#3B2214] mb-1.5">
              Select a cancellation reason
            </legend>
            {CANCELLATION_REASONS.map((option) => (
              <label
                key={option}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-sm cursor-pointer transition-colors ${
                  reason === option
                    ? 'bg-[#26150B] border-[#26150B] text-[#FFFDF8]'
                    : 'bg-[#FFFDF8] border-[#E5D4B3] text-[#3B2214] hover:bg-[#F6EEDF]'
                }`}
              >
                <input
                  type="radio"
                  name="cancellation-reason"
                  value={option}
                  checked={reason === option}
                  onChange={() => setReason(option)}
                  className="accent-[#D9AC54]"
                />
                <span>{option}</span>
              </label>
            ))}
          </fieldset>

          {reason === 'Other' && (
            <div>
              <label
                htmlFor="cancel-note"
                className="block text-xs font-semibold text-[#3B2214] mb-1.5"
              >
                Additional Details (optional)
              </label>
              <textarea
                id="cancel-note"
                rows={2}
                maxLength={250}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Tell us why you need to cancel..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#E5D4B3] text-sm text-[#26150B] focus:outline-none focus:ring-2 focus:ring-[#D9AC54] resize-none"
              />
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl bg-[#FDECEA] border border-[#E5B8B2] px-4 py-3 text-xs font-medium text-[#8C2D22]"
            >
              {errorMessage}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={handleClose}
              className="flex-1 py-3 px-4 rounded-full bg-[#ECE0CB] hover:bg-[#E2D2B6] text-[#26150B] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              No, Keep Order
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-3 px-4 rounded-full bg-[#9B3B2E] hover:bg-[#822E23] text-[#FFFDF8] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Cancelling...' : 'Yes, Cancel Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
