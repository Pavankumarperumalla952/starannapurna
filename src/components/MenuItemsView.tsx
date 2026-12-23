import { useMemo, useState } from 'react';
import { ArrowLeft, Minus, Plus, Search, ShoppingBag, X } from 'lucide-react';
import { formatINR } from '../data/menu';
import { CartEntry, CategoryId, DietaryType, MenuCategory, MenuItem, ServiceMode } from '../types';
import { FoodImage } from './FoodImage';

interface MenuItemsViewProps {
  mode: ServiceMode;
  categoryId: CategoryId;
  categories: MenuCategory[];
  items: MenuItem[];
  menuLoading: boolean;
  menuError: string;
  cart: Record<string, CartEntry>;
  onBackHome: () => void;
  onBackCategories: () => void;
  onSwitchCategory: (categoryId: CategoryId) => void;
  onAddItem: (item: MenuItem) => void;
  onUpdateQuantity: (itemId: string, delta: number) => void;
  onOpenCart: () => void;
  onRetryMenu?: () => void;
}

export function MenuItemsView({
  mode,
  categoryId,
  categories,
  items,
  menuLoading,
  menuError,
  cart,
  onBackHome,
  onBackCategories,
  onSwitchCategory,
  onAddItem,
  onUpdateQuantity,
  onOpenCart,
  onRetryMenu,
}: MenuItemsViewProps) {
  const [dietFilter, setDietFilter] = useState<'all' | DietaryType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const category =
    categories.find((cat) => cat.id === categoryId) ?? categories[0] ?? null;

  const allCategoryItems = useMemo(
    () =>
      category
        ? items.filter((item) => item.categoryId === category.id && item.available !== false)
        : [],
    [items, category],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCategoryItems.filter((item) => {
      if (dietFilter !== 'all' && item.dietary !== dietFilter) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [allCategoryItems, dietFilter, searchQuery]);

  const cartSummary = useMemo(() => {
    const entries = Object.values(cart);
    const totalQty = entries.reduce((sum, e) => sum + e.quantity, 0);
    const totalPrice = entries.reduce((sum, e) => sum + e.item.price * e.quantity, 0);
    return { totalQty, totalPrice };
  }, [cart]);

  const isDineIn = mode === 'dine-in';

  if (menuLoading) {
    return (
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-6 animate-pulse" aria-live="polite" aria-busy="true">
        <p className="sr-only">Loading dishes from Star Annapurna database...</p>
        <div className="h-[200px] rounded-[24px] bg-[#ECE0CB]" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-40 rounded-[18px] bg-[#FFFDF8] card-luxury-shadow p-6 space-y-3">
              <div className="h-4 w-24 rounded bg-[#ECE0CB]" />
              <div className="h-6 w-2/3 rounded bg-[#ECE0CB]" />
              <div className="h-4 w-full rounded bg-[#F0E6D3]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!category) {
    return (
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 py-14 text-center">
        <p className="font-serif text-xl text-[#26150B] mb-4">
          {menuError || 'This category is not available yet.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {menuError && onRetryMenu && (
            <button
              type="button"
              onClick={onRetryMenu}
              className="px-6 py-2.5 rounded-full bg-[#8C2D22] hover:bg-[#6E2219] text-[#FFFDF8] text-sm font-semibold cursor-pointer transition-colors"
            >
              Retry
            </button>
          )}
          <button
            type="button"
            onClick={onBackCategories}
            className="px-6 py-2.5 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-semibold cursor-pointer"
          >
            Back to Categories
          </button>
        </div>
      </div>
    );
  }

  const getCategoryCount = (cat: MenuCategory): number =>
    items.filter((item) => item.categoryId === cat.id && item.available !== false).length;

  return (
    <div className="animate-sa-fade-up max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-10 pb-28">
      {/* Navigation Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFFDF8] hover:bg-[#ECE0CB] text-[#3B2214] text-sm font-medium card-luxury-shadow transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
          <button
            type="button"
            onClick={onBackCategories}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#ECE0CB]/80 hover:bg-[#E2D2B6] text-[#3B2214] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>All Categories</span>
          </button>
        </div>

        <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#8C6825]">
          {isDineIn ? 'Reserve Dine In Menu' : 'Take Away Menu'}
        </p>
      </div>

      {menuError && (
        <div
          role="alert"
          className="mb-6 rounded-2xl bg-[#FDECEA] border border-[#E5B8B2] px-5 py-4 text-sm font-medium text-[#8C2D22] flex flex-wrap items-center justify-between gap-3"
        >
          <span>{menuError}</span>
          {onRetryMenu && (
            <button
              type="button"
              onClick={onRetryMenu}
              className="px-4 py-1.5 rounded-full bg-[#8C2D22] hover:bg-[#6E2219] text-[#FFFDF8] text-xs font-semibold cursor-pointer transition-colors"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Category Hero Strip */}
      <div className="relative rounded-[24px] overflow-hidden bg-[#26150B] card-luxury-shadow mb-7">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-5 relative min-h-[190px] md:min-h-[220px] overflow-hidden">
            <FoodImage
              src={category.image}
              alt={category.imageAlt}
              fallbackLabel={category.name}
              className="w-full h-full object-cover md:absolute md:inset-0"
            />
            <div
              aria-hidden="true"
              className="hidden md:block absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-[#26150B] to-transparent"
            />
          </div>
          <div className="md:col-span-7 flex flex-col justify-center px-6 sm:px-9 py-6 sm:py-8">
            <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#E9C878]">
              {isDineIn ? 'Reserve Dine In' : 'Take Away'}
              <span aria-hidden="true" className="mx-2 opacity-60">·</span>
              <span className="tabular-nums">{allCategoryItems.length} Dishes</span>
            </p>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-[#FFFDF8] leading-tight">
              {category.name}
            </h1>
            <p className="mt-2.5 text-sm sm:text-[15px] text-[#F6EEDF]/80 max-w-xl leading-relaxed">
              {category.tagline}
            </p>
          </div>
        </div>
      </div>

      {/* Horizontal Category Switcher Tabs */}
      <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 mb-7 pb-1">
        <div
          role="tablist"
          aria-label="Menu categories"
          className="inline-flex items-center gap-2 min-w-max"
        >
          {categories.map((cat) => {
            const active = cat.id === category.id;
            return (
              <button
                key={cat.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => {
                  onSwitchCategory(cat.id);
                  setSearchQuery('');
                  setDietFilter('all');
                }}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#26150B] text-[#E9C878]'
                    : 'bg-[#FFFDF8] text-[#6B5340] hover:bg-[#ECE0CB] hover:text-[#26150B]'
                }`}
              >
                {cat.name}{' '}
                <span className="tabular-nums opacity-75">({getCategoryCount(cat)})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-7 border-b border-[#E5D4B3]">
        <div
          role="group"
          aria-label="Dietary preference"
          className="inline-flex items-center p-1 rounded-xl bg-[#ECE0CB] self-start"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'veg', label: 'Veg' },
              { id: 'non-veg', label: 'Non-Veg' },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setDietFilter(option.id)}
              className={`px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                dietFilter === option.id
                  ? 'bg-[#FFFDF8] text-[#26150B] shadow-sm'
                  : 'text-[#6B5340] hover:text-[#26150B]'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#8C7259] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search in ${category.name}...`}
            aria-label={`Search dishes in ${category.name}`}
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#FFFDF8] text-sm text-[#26150B] placeholder:text-[#9A846E] border border-[#E5D4B3] focus:outline-none focus:ring-2 focus:ring-[#D9AC54] focus:border-[#D9AC54]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8C7259] hover:text-[#26150B] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Results Count */}
      <p className="text-xs font-medium text-[#6B5340] mb-5 tabular-nums">
        Showing {filteredItems.length} of {allCategoryItems.length} dishes in {category.name}
      </p>

      {/* Menu Item Cards Grid */}
      {allCategoryItems.length === 0 ? (
        <div className="rounded-[20px] bg-[#FFFDF8] card-luxury-shadow px-6 py-14 text-center">
          <p className="font-serif text-xl text-[#26150B] mb-2">
            No dishes currently available in {category.name}
          </p>
          <p className="text-sm text-[#6B5340] mb-5">
            Please check back shortly or explore another category.
          </p>
          <button
            type="button"
            onClick={onBackCategories}
            className="px-6 py-2.5 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-semibold cursor-pointer transition-colors"
          >
            Browse All Categories
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-[20px] bg-[#FFFDF8] card-luxury-shadow px-6 py-14 text-center">
          <p className="font-serif text-xl text-[#26150B] mb-2">No dishes matched your filter</p>
          <p className="text-sm text-[#6B5340] mb-5">
            Try clearing your search or switching back to all dishes.
          </p>
          <button
            type="button"
            onClick={() => {
              setDietFilter('all');
              setSearchQuery('');
            }}
            className="px-6 py-2.5 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-semibold cursor-pointer transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredItems.map((item) => {
            const qty = cart[item.id]?.quantity ?? 0;
            const isVeg = item.dietary === 'veg';
            const isAvailable = item.available !== false;

            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between bg-[#FFFDF8] rounded-[18px] p-5 sm:p-6 card-luxury-shadow transition-shadow duration-200 ${
                  isAvailable
                    ? 'hover:shadow-[0_18px_40px_-18px_rgba(50,30,17,0.28)]'
                    : 'opacity-70'
                }`}
              >
                <div>
                  {/* Quiet unboxed dietary & spice metadata */}
                  <div className="flex items-center gap-2 text-xs text-[#6B5340] mb-2.5">
                    <span
                      aria-hidden="true"
                      className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] border ${
                        isVeg ? 'border-[#2E7D32]' : 'border-[#A63A2B]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isVeg ? 'bg-[#2E7D32]' : 'bg-[#A63A2B]'
                        }`}
                      />
                    </span>
                    <span className="font-medium">{isVeg ? 'Veg' : 'Non-Veg'}</span>
                    <span aria-hidden="true" className="text-[#C9B396]">·</span>
                    <span>{item.spice}</span>
                    {item.signature && (
                      <>
                        <span aria-hidden="true" className="text-[#C9B396]">·</span>
                        <span className="font-semibold text-[#8C6825]">Chef&apos;s Signature</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-start justify-between gap-4">
                    <h2 className="font-serif text-lg sm:text-[19px] font-bold text-[#26150B] leading-snug">
                      {item.name}
                    </h2>
                    <span className="text-base sm:text-[17px] font-bold text-[#3B2214] tabular-nums shrink-0">
                      {formatINR(item.price)}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-[#6B5340] leading-relaxed">
                    {item.description}
                  </p>
                </div>

                {/* Action Footer */}
                <div className="mt-5 pt-4 border-t border-[#F2E8D6] flex items-center justify-between">
                  <span className="text-xs text-[#8C7259]">
                    {!isAvailable
                      ? 'Temporarily unavailable'
                      : isDineIn
                        ? 'Add to table pre-order'
                        : 'Packed fresh for pickup'}
                  </span>

                  {!isAvailable ? (
                    <span className="px-4 py-2 rounded-full bg-[#ECE0CB] text-[#6B5340] text-xs font-semibold whitespace-nowrap">
                      Unavailable
                    </span>
                  ) : qty === 0 ? (
                    <button
                      type="button"
                      onClick={() => onAddItem(item)}
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                      <span>Add</span>
                    </button>
                  ) : (
                    <div className="inline-flex items-center rounded-full bg-[#26150B] text-[#E9C878] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="px-3 py-2 hover:bg-[#3B2214] transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="min-w-[28px] text-center text-sm font-semibold text-[#FFFDF8] tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="px-3 py-2 hover:bg-[#3B2214] transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Floating Bottom Cart Summary Bar when bag has items */}
      {cartSummary.totalQty > 0 && (
        <div className="fixed bottom-4 inset-x-4 z-30 flex justify-center pointer-events-none">
          <button
            type="button"
            onClick={onOpenCart}
            className="pointer-events-auto w-full max-w-[540px] flex items-center justify-between gap-4 px-5 py-3.5 rounded-full bg-[#26150B] text-[#FFFDF8] shadow-[0_18px_40px_-10px_rgba(38,21,11,0.55)] hover:bg-[#331C0F] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 text-sm">
              <ShoppingBag className="w-4 h-4 text-[#E9C878] shrink-0" />
              <span className="font-semibold tabular-nums">
                {cartSummary.totalQty} {cartSummary.totalQty === 1 ? 'item' : 'items'}
              </span>
              <span aria-hidden="true" className="text-[#E9C878]/50">·</span>
              <span className="font-bold text-[#E9C878] tabular-nums">
                {formatINR(cartSummary.totalPrice)}
              </span>
            </div>
            <span className="text-xs sm:text-sm font-semibold text-[#E9C878] whitespace-nowrap">
              {isDineIn ? 'Review Table List →' : 'View Order Bag →'}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
