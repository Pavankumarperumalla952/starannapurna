import { useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { Clock, ExternalLink, MapPin, Navigation, Phone } from 'lucide-react';

const RESTAURANT_NAME = 'Star Annapurna Multi Cuisine Restaurant';
const RESTAURANT_POSITION = { lat: 18.776431, lng: 83.4233875 };
const GOOGLE_MAPS_URL =
  'https://www.google.com/maps/place/Star+Annapurna+Multi+Cuisine+Restaurant/@18.7764512,83.4233875,17.15z/data=!4m6!3m5!1s0x3a3b7937820fc621:0x4c7ba422c4cb3772!8m2!3d18.776431!4d83.4233875!16s%2Fg%2F11gydfv6l_?entry=ttu&g_ep=EgoyMDI2MTIxNi4wIKXMDSoASAFQAw%3D%3D';

interface LocationSectionProps {
  quotaExceeded: boolean;
}

function RestaurantMarker() {
  const [infoOpen, setInfoOpen] = useState(true);
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={RESTAURANT_POSITION}
        title={RESTAURANT_NAME}
        onClick={() => setInfoOpen((prev) => !prev)}
      >
        <Pin
          background="#26150B"
          borderColor="#D9AC54"
          glyphColor="#E9C878"
          scale={1.15}
        />
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={260}
          onCloseClick={() => setInfoOpen(false)}
        >
          <div className="p-1 text-[#26150B] font-sans space-y-1.5">
            <p className="font-serif font-bold text-sm leading-snug text-[#26150B]">
              {RESTAURANT_NAME}
            </p>
            <p className="text-xs text-[#6B5340]">
              Open Daily · 11:30 AM – 11:00 PM
            </p>
            <a
              href="tel:08693935656"
              className="block text-xs font-semibold text-[#8C6520] hover:underline tabular-nums"
            >
              086939 35656
            </a>
            <a
              href={GOOGLE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#26150B] underline hover:text-[#8C6520] pt-0.5"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3 h-3 shrink-0" strokeWidth={2} />
            </a>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function LocationSection({ quotaExceeded }: LocationSectionProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ?? '';
  const canRenderInteractiveMap = Boolean(apiKey) && !quotaExceeded;

  return (
    <section
      id="location"
      aria-labelledby="location-heading"
      className="bg-[#F6EEDF] border-t border-[#E5D4B3]"
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
        <div className="bg-[#FFFDF8] rounded-[24px] border border-[#E5D4B3] overflow-hidden card-luxury-shadow">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Location details panel */}
            <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8 bg-[#FFFDF8]">
              <div className="space-y-5">
                <div className="space-y-2">
                  <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#8C6520]">
                    Location &amp; Directions
                  </p>
                  <h2
                    id="location-heading"
                    className="font-serif text-2xl sm:text-3xl font-bold text-[#26150B] leading-tight"
                  >
                    Find Us on the Map
                  </h2>
                  <p className="text-sm font-medium text-[#6B5340]">
                    {RESTAURANT_NAME}
                  </p>
                </div>

                <div className="space-y-4 pt-2 border-t border-[#E5D4B3]/70">
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#F6EEDF] border border-[#E5D4B3] flex items-center justify-center shrink-0 text-[#8C6520]">
                      <MapPin className="w-4 h-4" strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B5340]">
                        Map Coordinates
                      </p>
                      <p className="text-sm font-semibold text-[#26150B] tabular-nums mt-0.5">
                        18.776431° N, 83.4233875° E
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#F6EEDF] border border-[#E5D4B3] flex items-center justify-center shrink-0 text-[#8C6520]">
                      <Clock className="w-4 h-4" strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B5340]">
                        Opening Hours
                      </p>
                      <p className="text-sm font-semibold text-[#26150B] mt-0.5">
                        Open Daily · 11:30 AM – 11:00 PM
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-full bg-[#F6EEDF] border border-[#E5D4B3] flex items-center justify-center shrink-0 text-[#8C6520]">
                      <Phone className="w-4 h-4" strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B5340]">
                        Call Restaurant
                      </p>
                      <a
                        href="tel:08693935656"
                        className="inline-block text-sm font-semibold text-[#26150B] hover:text-[#8C6520] transition-colors tabular-nums mt-0.5"
                      >
                        086939 35656
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <a
                  href={GOOGLE_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-bold tracking-[0.02em] transition-colors shadow-sm"
                >
                  <Navigation className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" strokeWidth={2.2} />
                </a>
              </div>
            </div>

            {/* Interactive Google Map panel */}
            <div className="lg:col-span-7 relative h-[340px] sm:h-[400px] lg:h-full lg:min-h-[420px] w-full bg-[#ECE0CB] border-t lg:border-t-0 lg:border-l border-[#E5D4B3]">
              {canRenderInteractiveMap ? (
                <APIProvider apiKey={apiKey} libraries={['marker']}>
                  <Map
                    defaultCenter={RESTAURANT_POSITION}
                    defaultZoom={17}
                    mapId="DEMO_MAP_ID"
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    gestureHandling="cooperative"
                    className="w-full h-full"
                  >
                    <RestaurantMarker />
                  </Map>
                </APIProvider>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 sm:p-10 bg-[#26150B] text-[#F6EEDF]">
                  <div className="w-12 h-12 rounded-full bg-[#D9AC54]/15 border border-[#D9AC54]/40 flex items-center justify-center text-[#E9C878] mb-4">
                    <MapPin className="w-6 h-6" strokeWidth={1.8} />
                  </div>
                  <h3 className="font-serif text-xl font-bold text-[#FFFDF8]">
                    {RESTAURANT_NAME}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#F6EEDF]/75 mt-1.5 tabular-nums">
                    18.776431° N, 83.4233875° E
                  </p>
                  <p className="text-xs text-[#F6EEDF]/60 mt-2 max-w-sm">
                    {quotaExceeded
                      ? 'The interactive map is temporarily unavailable. Use the link below to view our exact location on Google Maps.'
                      : 'View our exact pin and get directions directly on Google Maps.'}
                  </p>
                  <a
                    href={GOOGLE_MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] text-sm font-bold transition-colors"
                  >
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-4 h-4 shrink-0" strokeWidth={2} />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
