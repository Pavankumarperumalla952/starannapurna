import { ArrowLeft, ArrowRight, CalendarDays, Clock } from 'lucide-react';
import { MENU_CATEGORIES } from '../data/menu';
import { CategoryId, ServiceMode } from '../types';
import { FoodImage } from './FoodImage';

interface CategoryGridViewProps {
  mode: ServiceMode;
  pickupTime: string;
  onPickupTimeChange: (time: string) => void;
  onBackHome: () => void;
  onSelectCategory: (categoryId: CategoryId) => void;
  onSwitchMode: (mode: ServiceMode) => void;
  onOpenReserveModal: () => void;
}

const PICKUP_OPTIONS = [
  'ASAP · 20 min',
  '30 min',
  '45 min',
  '60 min',
];

export function CategoryGridView({
  mode,
  pickupTime,
  onPickupTimeChange,
  onBackHome,
  onSelectCategory,
  onSwitchMode,
  onOpenReserveModal,
}: CategoryGridViewProps) {
  const isDineIn = mode === 'dine-in';
  const totalItems = MENU_CATEGORIES.reduce((sum, c) => sum + c.count, 0);

  return (
    <div className="animate-sa-fade-up max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
      {/* Top Action Row: Back to Home + Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFFDF8] hover:bg-[#ECE0CB] text-[#3B2214] text-sm font-medium card-luxury-shadow transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AC54]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        {/* Functional interactive mode switcher */}
        <div
          role="group"
          aria-label="Switch dining service"
          className="inline-flex items-center p-1 rounded-full bg-[#ECE0CB]"
        >
          <button
            type="button"
            onClick={() => onSwitchMode('dine-in')}
            className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              isDineIn
                ? 'bg-[#26150B] text-[#E9C878] shadow-sm'
                : 'text-[#6B5340] hover:text-[#26150B]'
            }`}
          >
            Reserve Dine In
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('take-away')}
            className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
              !isDineIn
                ? 'bg-[#26150B] text-[#E9C878] shadow-sm'
                : 'text-[#6B5340] hover:text-[#26150B]'
            }`}
          >
            Take Away
          </button>
        </div>
      </div>

      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 mb-10 border-b border-[#E5D4B3]">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#8C6825] mb-2">
            {isDineIn ? 'Table Dining Experience' : 'Freshly Packed To Go'}
            <span aria-hidden="true" className="mx-2 text-[#C9A86A]">·</span>
            <span className="tabular-nums">{MENU_CATEGORIES.length} Categories</span>
            <span aria-hidden="true" className="mx-2 text-[#C9A86A]">·</span>
            <span className="tabular-nums">{totalItems} Dishes</span>
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#26150B] leading-tight text-balance">
            {isDineIn ? 'RESERVE DINE IN' : 'TAKE AWAY'}
          </h1>
          <p className="mt-2.5 text-[15px] sm:text-base text-[#6B5340] max-w-2xl">
            {isDineIn
              ? 'Explore our full kitchen menu, curate your table pre-order, or book a table directly for your party.'
              : 'Browse freshly prepared favourites crafted to travel hot and aromatic, ready for quick pickup.'}
          </p>
        </div>

        {/* Contextual Action Control */}
        {isDineIn ? (
          <button
            type="button"
            onClick={onOpenReserveModal}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap self-start lg:self-auto shadow-[0_6px_18px_-6px_rgba(200,152,61,0.65)]"
          >
            <CalendarDays className="w-4 h-4" />
            <span>Book a Table Now</span>
          </button>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 self-start lg:self-auto">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B5340] whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-[#8C6825]" />
              Pickup Ready:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PICKUP_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onPickupTimeChange(opt)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    pickupTime === opt
                      ? 'bg-[#D9AC54] text-[#26150B]'
                      : 'bg-[#FFFDF8] text-[#6B5340] hover:bg-[#ECE0CB] hover:text-[#26150B]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 7 Menu Category Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
        {MENU_CATEGORIES.map((category, index) => (
          <article
            key={category.id}
            onClick={() => onSelectCategory(category.id)}
            style={{ animationDelay: `${index * 40}ms` }}
            className="group flex flex-col bg-[#FFFDF8] rounded-[20px] overflow-hidden card-luxury-shadow hover:card-luxury-shadow-hover transition-all duration-300 ease-out hover:-translate-y-1 cursor-pointer animate-sa-fade-up"
          >
            <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#ECE0CB]">
              <FoodImage
                src={category.image}
                alt={category.imageAlt}
                fallbackLabel={category.name}
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#1A0E07]/60 via-[#1A0E07]/15 to-transparent"
              />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[#FFFDF8]">
                <span className="text-xs font-medium tracking-wide tabular-nums opacity-95">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="text-xs font-semibold tracking-wide tabular-nums">
                  {category.count} {category.count === 1 ? 'Item' : 'Items'}
                </span>
              </div>
            </div>

            <div className="flex flex-col flex-1 p-5 sm:p-6">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-serif text-xl sm:text-[22px] font-bold text-[#26150B] group-hover:text-[#7B4F1A] transition-colors">
                  {category.name}
                </h2>
                <span className="text-sm font-semibold text-[#8C6825] tabular-nums shrink-0">
                  ({category.count})
                </span>
              </div>
              <p className="mt-2 text-sm text-[#6B5340] leading-relaxed flex-1">
                {category.tagline}
              </p>

              <div className="mt-5 pt-4 border-t border-[#F0E6D3] flex items-center justify-between text-sm font-semibold text-[#3B2214]">
                <span className="group-hover:text-[#8C6825] transition-colors">View Dishes</span>
                <ArrowRight className="w-4 h-4 text-[#8C6825] transition-transform duration-200 group-hover:translate-x-1" />
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
