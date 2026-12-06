import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { motion } from 'framer-motion';
import { MapPin, Maximize2, Minimize2, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDistrict } from '../lib/constants';
import { GENTLE_SPRING } from '../lib/motion';
import type { VenueView } from '../types/api';

// Real Hanoi district centers (used until backend VenueView exposes explicit lat/lng)
const HANOI_CENTER: [number, number] = [21.0285, 105.8342];

const DISTRICT_COORDS: Record<string, [number, number]> = {
  CAU_GIAY: [21.0318, 105.7889],
  DONG_DA: [21.0124, 105.8256],
  BA_DINH: [21.0358, 105.8141],
  HOAN_KIEM: [21.0245, 105.8532],
  HAI_BA_TRUNG: [21.0005, 105.8594],
  THANH_XUAN: [20.9953, 105.8058],
  HA_DONG: [20.9718, 105.7768],
  LONG_BIEN: [21.0452, 105.8878],
  NAM_TU_LIEM: [21.0279, 105.7689],
  TAY_HO: [21.0648, 105.8235],
};

const PIN_PALETTE = ['#FF8A1F', '#7C5CFF', '#EC5FD4', '#16A34A', '#0284C7'];

type VenueWithOptionalGeo = VenueView & { lat?: number; lng?: number };

function resolveVenueCoords(venue: VenueWithOptionalGeo): [number, number] {
  if (typeof venue.lat === 'number' && typeof venue.lng === 'number') {
    return [venue.lat, venue.lng];
  }
  const base = DISTRICT_COORDS[venue.district_code] || HANOI_CENTER;
  // Deterministic tiny offset per venue.id so multiple venues in one district never stack identically
  const jitterLat = (((venue.id * 37) % 11) - 5) * 0.0012;
  const jitterLng = (((venue.id * 53) % 11) - 5) * 0.0014;
  return [base[0] + jitterLat, base[1] + jitterLng];
}

interface BadmintonMapProps {
  venues: VenueView[];
  openCountByVenue: Record<number, number>;
  selectedVenueId?: number;
  selectedDistrict?: string;
  totalSessions: number;
  isAuthenticated: boolean;
  onSelectVenue: (venueId: number) => void;
  defaultExpanded?: boolean;
  showCreateButton?: boolean;
}

export function BadmintonMap({
  venues,
  openCountByVenue,
  selectedVenueId,
  selectedDistrict,
  totalSessions,
  isAuthenticated,
  onSelectVenue,
  defaultExpanded = false,
  showCreateButton = true,
}: BadmintonMapProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const selectedVenueObj = useMemo(
    () => venues.find((v) => v.id === selectedVenueId),
    [venues, selectedVenueId],
  );

  // Initialize Leaflet map with open CartoDB Voyager (OpenStreetMap) tiles
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: HANOI_CENTER,
      zoom: 12,
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false,
    });

    // OpenStreetMap data rendered with clean light Voyager tiles + pastel CSS tint
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      maxZoom: 19,
      attribution: '&copy; OSM &copy; CARTO',
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Keep map size synced smoothly when expanding/collapsing
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (expanded) {
      map.dragging.enable();
      map.touchZoom.enable();
    } else {
      map.dragging.enable();
    }
    const timer = window.setTimeout(() => {
      map.invalidateSize({ animate: true });
    }, 320);
    return () => window.clearTimeout(timer);
  }, [expanded]);

  // Render interactive playful pins for all active venues
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    for (const v of venues) {
      const coords = resolveVenueCoords(v);
      const openCount = openCountByVenue[v.id] || 0;
      const isSelected = selectedVenueId === v.id;
      const color = isSelected
        ? '#111318'
        : PIN_PALETTE[v.id % PIN_PALETTE.length];

      const icon = L.divIcon({
        className: '',
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        popupAnchor: [0, -16],
        html: `
          <div class="mm-pin-wrap ${isSelected ? 'is-active' : ''}">
            ${
              openCount > 0 || isSelected
                ? `<span class="mm-pin-halo" style="background:${color};"></span>`
                : ''
            }
            <span class="mm-pin-dot" style="background:${color};">
              ${openCount > 0 ? openCount : '•'}
            </span>
          </div>
        `,
      });

      const marker = L.marker(coords, { icon });
      const popupEl = document.createElement('div');
      popupEl.style.minWidth = '175px';
      popupEl.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:4px;">
          <span style="font-size:10px;font-weight:700;color:#7C5CFF;">${formatDistrict(v.district_code)}</span>
          <strong style="font-family:'Bricolage Grotesque',sans-serif;font-size:14px;color:#111318;">${v.name}</strong>
          <span style="font-size:11px;color:#525866;line-height:1.35;">${v.address}</span>
          <button type="button" data-select-venue="${v.id}" style="margin-top:6px;width:100%;border:0;border-radius:9999px;background:#FF8A1F;color:#fff;font-size:11px;font-weight:700;padding:7px 10px;cursor:pointer;">
            Xem ${openCount} kèo tại sân này →
          </button>
        </div>
      `;

      popupEl.addEventListener('click', (ev) => {
        const target = ev.target as HTMLElement | null;
        if (target?.closest('[data-select-venue]')) {
          onSelectVenue(v.id);
          marker.closePopup();
        }
      });

      marker.bindPopup(popupEl);
      marker.addTo(layer);
    }
  }, [venues, openCountByVenue, selectedVenueId, onSelectVenue]);

  // Smooth flyTo camera animation when venue or district changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (selectedVenueObj) {
      map.flyTo(resolveVenueCoords(selectedVenueObj), 14, { duration: 0.75 });
    } else if (selectedDistrict && DISTRICT_COORDS[selectedDistrict]) {
      map.flyTo(DISTRICT_COORDS[selectedDistrict], 13, { duration: 0.75 });
    } else {
      map.flyTo(HANOI_CENTER, 12, { duration: 0.7 });
    }
  }, [selectedVenueObj, selectedDistrict]);

  return (
    <motion.div
      layout
      animate={{ height: expanded ? 330 : 154 }}
      transition={GENTLE_SPRING}
      className="relative w-full overflow-hidden rounded-[24px] border border-[#ECEFF4] bg-[#E8F6FF] shadow-card-soft"
      style={{
        backgroundImage: 'url(/assets/home-map.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Live Interactive OpenStreetMap Canvas */}
      <div
        ref={containerRef}
        className="matchmate-leaflet h-full w-full z-0"
        aria-label="Bản đồ sân cầu lông mở OpenStreetMap Hà Nội"
      />

      {/* Top-Left Live Location & Open Map Pill */}
      <div className="pointer-events-none absolute top-3 left-3 z-[400] flex items-center gap-1.5">
        <span className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-[#111318] shadow-card-soft backdrop-blur-md">
          <MapPin className="h-3.5 w-3.5 text-[#FF8A1F]" />
          <span className="max-w-[165px] truncate">
            {selectedVenueObj
              ? selectedVenueObj.name
              : selectedDistrict
                ? `${formatDistrict(selectedDistrict)}, Hà Nội`
                : 'Hà Nội'}
          </span>
          <span className="font-mono text-[10px] text-[#7C5CFF]">• {totalSessions} kèo</span>
        </span>
      </div>

      {/* Top-Right Quick Create Pill */}
      {showCreateButton && (
        <motion.div
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.94 }}
          className="absolute top-3 right-3 z-[400]"
        >
          <Link
            to={isAuthenticated ? '/sessions/new' : '/auth'}
            className="inline-flex items-center gap-1 rounded-full bg-[#111318] px-3 py-1.5 text-[11px] font-bold text-white shadow-card-soft transition hover:bg-[#232732]"
          >
            <Plus className="h-3.5 w-3.5" />
            Tạo kèo
          </Link>
        </motion.div>
      )}

      {/* Bottom-Left Expand/Collapse Interactive Map Button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setExpanded((v) => !v)}
        className="absolute bottom-3 left-3 z-[400] inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-[#111318] shadow-card-soft backdrop-blur-md transition hover:bg-white"
      >
        {expanded ? (
          <>
            <Minimize2 className="h-3.5 w-3.5 text-[#7C5CFF]" />
            Thu gọn bản đồ
          </>
        ) : (
          <>
            <Maximize2 className="h-3.5 w-3.5 text-[#7C5CFF]" />
            Mở rộng bản đồ ({venues.length} sân)
          </>
        )}
      </motion.button>
    </motion.div>
  );
}
