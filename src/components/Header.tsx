import { ShoppingBag, CalendarDays } from 'lucide-react';
import { AppView, ServiceMode } from '../types';

interface HeaderProps {
  view: AppView;
  activeMode: ServiceMode;
  dineInCount: number;
  takeAwayCount: number;
  savedActivityCount: number;
  onNavigateHome: () => void;
  onOpenMode: (mode: ServiceMode) => void;
  onOpenActivity: () => void;
  onOpenCart: (mode: ServiceMode) => void;
  onOpenReserveModal: () => void;
}

export function Header({
  view,
  activeMode,
  dineInCount,
  takeAwayCount,
  savedActivityCount,
  onNavigateHome,
  onOpenMode,
  onOpenActivity,
  onOpenCart,
  onOpenReserveModal,
}: HeaderProps) {
  const isHome = view.page === 'home';
  const isDineIn =
    (view.page === 'categories' || view.page === 'items') && view.mode === 'dine-in';
  const isTakeAway =
    (view.page === 'categories' || view.page === 'items') && view.mode === 'take-away';
  const isActivity = view.page === 'activity';

  const currentBagMode: ServiceMode =
    view.page === 'categories' || view.page === 'items' ? view.mode : activeMode;
  const currentBagCount = currentBagMode === 'dine-in' ? dineInCount : takeAwayCount;

  const linkClass = (active: boolean) =>
    `relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
      active
        ? 'text-[#E9C878] after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[1.5px] after:bg-[#D9AC54]'
        : 'text-[#F6EEDF]/80 hover:text-[#FFFDF8]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#26150B]/95 backdrop-blur-md border-b border-[#D9AC54]/20">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand wordmark (single text element) */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="font-serif text-base sm:text-lg font-bold tracking-[0.06em] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AC54] rounded-sm"
        >
          <span className="text-[#FFFDF8]">STAR</span>{' '}
          <span className="text-[#E9C878]">ANNAPURNA</span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 lg:gap-8"
        >
          <button type="button" onClick={onNavigateHome} className={linkClass(isHome)}>
            Home
          </button>
          <button
            type="button"
            onClick={() => onOpenMode('dine-in')}
            className={linkClass(isDineIn)}
          >
            Dine In
          </button>
          <button
            type="button"
            onClick={() => onOpenMode('take-away')}
            className={linkClass(isTakeAway)}
          >
            Take Away
          </button>
          <button type="button" onClick={onOpenActivity} className={linkClass(isActivity)}>
            {savedActivityCount > 0 ? `My Orders (${savedActivityCount})` : 'My Orders'}
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {currentBagCount > 0 || isTakeAway || isDineIn ? (
            <button
              type="button"
              onClick={() => onOpenCart(currentBagMode)}
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9C878] focus-visible:ring-offset-2 focus-visible:ring-offset-[#26150B]"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>
                {currentBagMode === 'dine-in' ? 'Table List' : 'Order Bag'}
                <span className="tabular-nums"> ({currentBagCount})</span>
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenReserveModal}
              className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9C878] focus-visible:ring-offset-2 focus-visible:ring-offset-[#26150B]"
            >
              <CalendarDays className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>Reserve Table</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
