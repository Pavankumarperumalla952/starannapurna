import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import {
  RESERVATION_CANCELLATION_REASONS,
  ReservationCancellationReason,
  ReservationRecord,
} from '../types';

interface CancelReservationModalProps {
  reservation: ReservationRecord | null;
  submitting: boolean;
  errorMessage: string;
  onKeepReservation: () => void;
  onConfirmCancel: (reason: ReservationCancellationReason) => void;
}

export function CancelReservationModal({
  reservation,
  submitting,
  errorMessage,
  onKeepReservation,
  onConfirmCancel,
}: CancelReservationModalProps) {
  const [reason, setReason] = useState<ReservationCancellationReason>('Change of plans');

  if (!reservation) return null;

  const handleClose = () => {
    if (submitting) return;
    setReason('Change of plans');
    onKeepReservation();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    onConfirmCancel(reason);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cancel-reservation-title"
    >
      <div
        className="absolute inset-0 bg-[#1A0E07]/65 backdrop-blur-[2px]"
        onClick={handleClose}
      />

      <div className="relative z-10 w-full max-w-md max-h-[92vh] overflow-y-auto rounded-[24px] bg-[#FFFDF8] shadow-2xl animate-sa-fade-up">
        <div className="px-6 py-5 bg-[#26150B] text-[#FFFDF8] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#E9C878] shrink-0" />
            <div>
              <p className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#E9C878]">
                Reservation {reservation.id}
              </p>
              <h2
                id="cancel-reservation-title"
                className="font-serif text-lg sm:text-xl font-bold leading-tight"
              >
                Cancel Reservation
              </h2>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={handleClose}
            aria-label="Close reservation cancellation popup"
            className="p-2 rounded-full text-[#F6EEDF]/80 hover:text-[#FFFDF8] hover:bg-[#3B2214] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-6 space-y-5">
          <div>
            <p className="font-serif text-lg font-bold text-[#26150B]">
              Are you sure you want to cancel this reservation?
            </p>
            <p className="mt-1.5 text-sm text-[#6B5340] leading-relaxed tabular-nums">
              {reservation.date} · {reservation.timeSlot} · {reservation.guests}{' '}
              {reservation.guests === 1 ? 'Guest' : 'Guests'} · {reservation.seating}
            </p>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-[#3B2214] mb-1.5">
              Select a cancellation reason
            </legend>
            {RESERVATION_CANCELLATION_REASONS.map((option) => (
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
                  name="reservation-cancellation-reason"
                  value={option}
                  checked={reason === option}
                  onChange={() => setReason(option)}
                  className="accent-[#D9AC54]"
                />
                <span>{option}</span>
              </label>
            ))}
          </fieldset>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl bg-[#FDECEA] border border-[#E5B8B2] px-4 py-3 text-xs font-medium text-[#8C2D22]"
            >
              {errorMessage}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={handleClose}
              className="flex-1 py-3 px-4 rounded-full bg-[#ECE0CB] hover:bg-[#E2D2B6] text-[#26150B] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              No, Keep Table
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-3 px-4 rounded-full bg-[#9B3B2E] hover:bg-[#822E23] text-[#FFFDF8] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Cancelling...' : 'Yes, Cancel Reservation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
