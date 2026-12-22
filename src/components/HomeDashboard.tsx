import { ArrowRight, Clock, Phone } from 'lucide-react';
import { BRAND_IMAGES } from '../data/menu';
import { ServiceMode } from '../types';
import { FoodImage } from './FoodImage';

interface HomeDashboardProps {
  onSelectMode: (mode: ServiceMode) => void;
}

export function HomeDashboard({ onSelectMode }: HomeDashboardProps) {
  return (
    <div className="animate-sa-fade-up">
      {/* Main Hero Banner using the newly uploaded restaurant interior photo */}
      <section className="relative w-full h-[300px] sm:h-[380px] lg:h-[440px] bg-[#26150B] overflow-hidden">
        <FoodImage
          src={BRAND_IMAGES.heroBanner}
          alt="STAR ANNAPURNA — Indian Multi-Cuisine Restaurant interior"
          fallbackLabel="STAR ANNAPURNA"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        {/* Subtle warm dark overlay for crisp readability */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#1A0E07]/70 via-[#26150B]/60 to-[#1A0E07]/80"
        />

        {/* Centered Restaurant Branding Overlay */}
        <div className="relative z-10 h-full max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col items-center justify-center text-center">
          <h1 className="font-serif text-[36px] sm:text-[54px] md:text-[68px] lg:text-[78px] font-bold tracking-[0.06em] leading-none drop-shadow-[0_4px_20px_rgba(0,0,0,0.65)]">
            <span className="text-[#FFFDF8]">STAR</span>{' '}
            <span className="text-[#E9C878]">ANNAPURNA</span>
          </h1>

          {/* Thin gold divider with center diamond accent */}
          <div aria-hidden="true" className="my-4 sm:my-5 flex items-center justify-center gap-3 w-44 sm:w-56">
            <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-[#D9AC54]" />
            <span className="w-2 h-2 rotate-45 bg-[#D9AC54] shrink-0" />
            <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#D9AC54]" />
          </div>

          <p className="text-sm sm:text-base md:text-lg font-medium tracking-[0.12em] text-[#F6EEDF] drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]">
            Indian Multi-Cuisine Restaurant
          </p>

          <p className="mt-2.5 sm:mt-3 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium tracking-[0.08em] text-[#F6EEDF]/90 tabular-nums drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
            <Clock className="w-3.5 h-3.5 text-[#E9C878] shrink-0" strokeWidth={2} />
            <span>Open Daily · 11:30 AM – 11:00 PM</span>
          </p>

          <a
            href="tel:08693935656"
            className="mt-2 sm:mt-2.5 inline-flex items-center gap-2 text-sm sm:text-base font-medium tracking-[0.12em] text-[#E9C878] hover:text-[#FFFDF8] transition-colors tabular-nums whitespace-nowrap drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9AC54] rounded-sm px-2 py-0.5"
          >
            <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" strokeWidth={2} />
            <span>086939 35656</span>
          </a>
        </div>
      </section>

      {/* Two Primary Category Cards: RESERVE DINE IN & TAKE AWAY */}
      <section
        aria-label="Choose dining option"
        className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 lg:py-16"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7 lg:gap-10 items-stretch">
          {/* Category 1: RESERVE DINE IN */}
          <article
            onClick={() => onSelectMode('dine-in')}
            className="group flex flex-col bg-[#FFFDF8] rounded-[24px] overflow-hidden card-luxury-shadow hover:card-luxury-shadow-hover transition-all duration-300 ease-out hover:-translate-y-1 cursor-pointer"
          >
            <div className="relative w-full aspect-[16/9] overflow-hidden bg-[#ECE0CB]">
              <FoodImage
                src={BRAND_IMAGES.dineInCard}
                alt="Star Annapurna dine-in spread of Indian curries, tandoori starters, biryani and breads"
                fallbackLabel="Reserve Dine In"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
              />
            </div>

            <div className="flex flex-col flex-1 items-center text-center px-6 sm:px-10 py-8 sm:py-10">
              <h2 className="font-serif text-[26px] sm:text-[32px] font-bold tracking-[0.03em] text-[#26150B] leading-tight">
                RESERVE DINE IN
              </h2>
              <p className="mt-3 text-[15px] sm:text-base text-[#6B5340] max-w-sm leading-relaxed">
                Book your table and enjoy your favourite food.
              </p>

              <div className="mt-7 pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectMode('dine-in');
                  }}
                  className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-[15px] font-semibold transition-all duration-200 shadow-[0_6px_18px_-6px_rgba(200,152,61,0.65)] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B2214] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFDF8]"
                >
                  <span>Explore Menu</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </article>

          {/* Category 2: TAKE AWAY */}
          <article
            onClick={() => onSelectMode('take-away')}
            className="group flex flex-col bg-[#FFFDF8] rounded-[24px] overflow-hidden card-luxury-shadow hover:card-luxury-shadow-hover transition-all duration-300 ease-out hover:-translate-y-1 cursor-pointer"
          >
            <div className="relative w-full aspect-[16/9] overflow-hidden bg-[#ECE0CB]">
              <FoodImage
                src={BRAND_IMAGES.takeAwayCard}
                alt="Star Annapurna takeaway Indian feast with curries, saffron rice, samosas and naan"
                fallbackLabel="Take Away"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.035]"
              />
            </div>

            <div className="flex flex-col flex-1 items-center text-center px-6 sm:px-10 py-8 sm:py-10">
              <h2 className="font-serif text-[26px] sm:text-[32px] font-bold tracking-[0.03em] text-[#26150B] leading-tight">
                TAKE AWAY
              </h2>
              <p className="mt-3 text-[15px] sm:text-base text-[#6B5340] max-w-sm leading-relaxed">
                Order your favourite food and take it away.
              </p>

              <div className="mt-7 pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectMode('take-away');
                  }}
                  className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-[15px] font-semibold transition-all duration-200 shadow-[0_6px_18px_-6px_rgba(200,152,61,0.65)] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B2214] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFDF8]"
                >
                  <span>Explore Menu</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
