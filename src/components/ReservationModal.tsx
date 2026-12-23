import { useState } from 'react';
import { CalendarDays, CheckCircle2, Users, X } from 'lucide-react';
import { formatINR } from '../data/menu';
import { CartEntry, ReservationRecord } from '../types';

interface ReservationModalProps {
  open: boolean;
  preOrderCart: Record<string, CartEntry>;
  isAuthenticated: boolean;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onConfirmReservation: (
    record: Omit<ReservationRecord, 'id' | 'ownerId' | 'status' | 'createdAt'>,
  ) => Promise<ReservationRecord>;
}

const TIME_SLOTS = [
  '11:30 AM',
  '12:00 PM',
  '12:30 PM',
  '1:00 PM',
  '1:30 PM',
  '2:00 PM',
  '2:30 PM',
  '3:00 PM',
  '3:30 PM',
  '4:00 PM',
  '4:30 PM',
  '5:00 PM',
  '5:30 PM',
  '6:00 PM',
  '6:30 PM',
  '7:00 PM',
  '7:30 PM',
  '8:00 PM',
  '8:30 PM',
  '9:00 PM',
  '9:30 PM',
  '10:00 PM',
  '10:30 PM',
  '11:00 PM',
];

const SEATING_OPTIONS: ReservationRecord['seating'][] = [
  'Indoor AC',
  'Family Booth',
  'Private Dining',
  'Window Table',
];

const GUEST_OPTIONS = Array.from({ length: 50 }, (_, i) => i + 1);

function getTodayIso(): string {
  const d = new Date();
  return d.toISOString().split('T')[0];
}

export function ReservationModal({
  open,
  preOrderCart,
  isAuthenticated,
  onClose,
  onSignIn,
  onConfirmReservation,
}: ReservationModalProps) {
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(getTodayIso);
  const [timeSlot, setTimeSlot] = useState('7:30 PM');
  const [guests, setGuests] = useState(2);
  const [seating, setSeating] = useState<ReservationRecord['seating']>('Family Booth');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<ReservationRecord | null>(null);

  if (!open) return null;

  const preOrderEntries = Object.values(preOrderCart);
  const preOrderTotal = preOrderEntries.reduce(
    (sum, entry) => sum + entry.item.price * entry.quantity,
    0,
  );

  const handleClose = () => {
    if (submitting) return;
    setConfirmed(null);
    setError('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setError('Please sign in with Google to save your table reservation.');
      return;
    }
    if (!guestName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (phone.trim().length < 7) {
      setError('Please enter a valid phone number.');
      return;
    }
    setError('');
    setSubmitting(true);

    try {
      const record = await onConfirmReservation({
        guestName: guestName.trim(),
        phone: phone.trim(),
        date,
        timeSlot,
        guests,
        seating,
        notes: notes.trim(),
        preOrderItems: preOrderEntries.map((entry) => ({
          name: entry.item.name,
          quantity: entry.quantity,
          price: entry.item.price,
        })),
        preOrderTotal,
      });

      setConfirmed(record);
      setGuestName('');
      setPhone('');
      setNotes('');
    } catch (err) {
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as {
            error?: string;
            path?: string | null;
          };
          if (parsed && typeof parsed.error === 'string') {
            const detail = parsed.path ? ` (${parsed.path})` : '';
            setError(
              parsed.error.toLowerCase().includes('permission')
                ? `Missing or insufficient permissions while saving your reservation${detail}. Please sign out and sign back in with a verified Google account, or verify that the deployed Firestore security rules match this app.`
                : `Unable to save reservation${detail}: ${parsed.error}`,
            );
          } else {
            setError(err.message);
          }
        } catch {
          setError(err.message);
        }
      } else {
        setError('Unable to save reservation. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Reserve a Dine-In Table"
    >
      <div
        className="absolute inset-0 bg-[#1A0E07]/65 backdrop-blur-[2px]"
        onClick={handleClose}
      />

      <div className="relative z-10 w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-[24px] bg-[#FFFDF8] shadow-2xl animate-sa-fade-up">
        {/* Header */}
        <div className="px-6 sm:px-7 py-5 bg-[#26150B] text-[#FFFDF8] flex items-center justify-between sticky top-0 z-10">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#E9C878]">
              STAR ANNAPURNA
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-bold leading-tight mt-0.5">
              Reserve Dine-In Table
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close reservation dialog"
            className="p-2 rounded-full text-[#F6EEDF]/80 hover:text-[#FFFDF8] hover:bg-[#3B2214] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmed ? (
          <div className="px-6 sm:px-8 py-9 text-center">
            <CheckCircle2 className="w-12 h-12 text-[#2E7D32] mx-auto mb-4" strokeWidth={1.75} />
            <h3 className="font-serif text-2xl font-bold text-[#26150B]">
              Table Reserved
            </h3>
            <p className="mt-1.5 text-sm text-[#6B5340]">
              Booking Reference <span className="font-bold text-[#26150B] tabular-nums">{confirmed.id}</span>
            </p>

            <div className="mt-6 rounded-2xl bg-[#F6EEDF] p-5 text-left space-y-2.5 text-sm text-[#26150B]">
              <div className="flex justify-between">
                <span className="text-[#6B5340]">Guest</span>
                <span className="font-semibold">{confirmed.guestName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5340]">Date & Time</span>
                <span className="font-semibold tabular-nums">
                  {confirmed.date} · {confirmed.timeSlot}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B5340]">Party & Seating</span>
                <span className="font-semibold tabular-nums">
                  {confirmed.guests} {confirmed.guests === 1 ? 'Guest' : 'Guests'} · {confirmed.seating}
                </span>
              </div>
              {confirmed.preOrderItems.length > 0 && (
                <div className="pt-2.5 mt-2 border-t border-[#E5D4B3]">
                  <p className="text-xs font-semibold text-[#8C6825] mb-1.5">
                    Attached Table Pre-Order ({formatINR(confirmed.preOrderTotal)})
                  </p>
                  <p className="text-xs text-[#6B5340] leading-relaxed">
                    {confirmed.preOrderItems
                      .map((i) => `${i.name} × ${i.quantity}`)
                      .join(', ')}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="mt-7 w-full py-3 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-semibold transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-6 sm:px-7 py-6 space-y-5">
            {!isAuthenticated && (
              <div className="rounded-xl bg-[#FDF4E0] border border-[#E5D4B3] px-4 py-3 text-xs text-[#3B2214] flex items-center justify-between gap-3">
                <span>Sign in with Google to confirm and track your reservation.</span>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="px-3.5 py-1.5 rounded-full bg-[#26150B] text-[#E9C878] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Sign In
                </button>
              </div>
            )}

            {preOrderEntries.length > 0 && (
              <div className="rounded-xl bg-[#F6EEDF] px-4 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm">
                <span className="text-[#3B2214]">
                  Pre-order attached:{' '}
                  <strong className="tabular-nums">
                    {preOrderEntries.reduce((s, e) => s + e.quantity, 0)} dishes
                  </strong>
                </span>
                <span className="font-bold text-[#26150B] tabular-nums">
                  {formatINR(preOrderTotal)}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="res-name" className="block text-xs font-semibold text-[#3B2214] mb-1.5">
                  Full Name
                </label>
                <input
                  id="res-name"
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="e.g. Ananya Sharma"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#E5D4B3] text-sm text-[#26150B] focus:outline-none focus:ring-2 focus:ring-[#D9AC54]"
                />
              </div>
              <div>
                <label htmlFor="res-phone" className="block text-xs font-semibold text-[#3B2214] mb-1.5">
                  Phone Number
                </label>
                <input
                  id="res-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#E5D4B3] text-sm text-[#26150B] focus:outline-none focus:ring-2 focus:ring-[#D9AC54]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="res-date" className="flex items-center gap-1.5 text-xs font-semibold text-[#3B2214] mb-1.5">
                  <CalendarDays className="w-3.5 h-3.5 text-[#8C6825]" />
                  Date
                </label>
                <input
                  id="res-date"
                  type="date"
                  min={getTodayIso()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#E5D4B3] text-sm text-[#26150B] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D9AC54]"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="res-guests" className="flex items-center gap-1.5 text-xs font-semibold text-[#3B2214]">
                    <Users className="w-3.5 h-3.5 text-[#8C6825]" />
                    Number of Guests
                  </label>
                  <span className="text-xs font-semibold text-[#8C6825] tabular-nums">
                    {guests} {guests === 1 ? 'Guest' : 'Guests'}
                  </span>
                </div>
                <select
                  id="res-guests"
                  value={guests}
                  onChange={(e) => setGuests(Math.min(50, Math.max(1, Number(e.target.value))))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#E5D4B3] text-sm text-[#26150B] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#D9AC54]"
                >
                  {GUEST_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="block text-xs font-semibold text-[#3B2214]">
                  Preferred Time Slot
                </span>
                <span className="text-xs font-semibold text-[#8C6825] tabular-nums">
                  {timeSlot}
                </span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeSlot(slot)}
                    className={`px-2.5 py-2 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                      timeSlot === slot
                        ? 'bg-[#26150B] text-[#E9C878]'
                        : 'bg-[#F6EEDF] text-[#6B5340] hover:bg-[#ECE0CB]'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#3B2214] mb-2">
                Seating Area
              </span>
              <div className="grid grid-cols-2 gap-2">
                {SEATING_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSeating(opt)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      seating === opt
                        ? 'bg-[#D9AC54] text-[#26150B]'
                        : 'bg-[#F6EEDF] text-[#6B5340] hover:bg-[#ECE0CB]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="res-notes" className="block text-xs font-semibold text-[#3B2214] mb-1.5">
                Special Occasion or Request (optional)
              </label>
              <input
                id="res-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Birthday setup, high chair, mild spice..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#E5D4B3] text-sm text-[#26150B] focus:outline-none focus:ring-2 focus:ring-[#D9AC54]"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-[#9B3B2E]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Reserving Table...' : 'Confirm Table Reservation'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
