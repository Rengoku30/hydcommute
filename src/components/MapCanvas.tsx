import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { ChevronDown, ChevronUp, ExternalLink, Layers, Map as MapIcon } from 'lucide-react';
import { HYDERABAD_METRO } from '../data/hyderabadMetro';
import { HYDERABAD_BOUNDS, isWithinHyderabad } from '../data/hyderabadPlaces';
import { buildGoogleMapsDirectionsUrl } from '../engine/pricing';
import { getStopLetter } from '../engine/routeOptimizer';
import { RouteResult, StopPoint } from '../types/trip';

interface MapCanvasProps {
  stops: StopPoint[];
  route: RouteResult;
  isRouting: boolean;
  darkMode: boolean;
  pickingStopIndex: number | null;
  previewCoords: [number, number][] | null;
  onMapPick: (lat: number, lng: number) => void;
  onOutOfBoundsClick: () => void;
}

const LEG_COLORS = ['#FF4D00', '#111111', '#5A5A5A', '#D93800', '#333333', '#FF7A00', '#000000'];

export const MapCanvas: React.FC<MapCanvasProps> = ({
  stops,
  route,
  isRouting,
  darkMode,
  pickingStopIndex,
  previewCoords,
  onMapPick,
  onOutOfBoundsClick,
}) => {
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const metroLayerRef = useRef<L.LayerGroup | null>(null);
  const previewLayerRef = useRef<L.LayerGroup | null>(null);

  const [showMetroLines, setShowMetroLines] = useState(true);
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const pickIndexRef = useRef(pickingStopIndex);
  pickIndexRef.current = pickingStopIndex;
  const onMapPickRef = useRef(onMapPick);
  onMapPickRef.current = onMapPick;
  const onOobRef = useRef(onOutOfBoundsClick);
  onOobRef.current = onOutOfBoundsClick;

  useEffect(() => {
    if (pickingStopIndex !== null || previewCoords) {
      setMobileExpanded(true);
    }
  }, [pickingStopIndex, previewCoords]);

  useEffect(() => {
    if (!mapElRef.current || mapInstanceRef.current) return;

    const map = L.map(mapElRef.current, {
      center: [HYDERABAD_BOUNDS.center.lat, HYDERABAD_BOUNDS.center.lng],
      zoom: 12,
      minZoom: 10,
      maxZoom: 18,
      maxBounds: [
        [HYDERABAD_BOUNDS.minLat - 0.08, HYDERABAD_BOUNDS.minLng - 0.08],
        [HYDERABAD_BOUNDS.maxLat + 0.08, HYDERABAD_BOUNDS.maxLng + 0.08],
      ],
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    routeLayerRef.current = L.layerGroup().addTo(map);
    metroLayerRef.current = L.layerGroup().addTo(map);
    previewLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pickIndexRef.current === null) return;
      const { lat, lng } = e.latlng;
      if (!isWithinHyderabad(lat, lng)) {
        onOobRef.current();
        return;
      }
      onMapPickRef.current(lat, lng);
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const t = setTimeout(() => {
      map.invalidateSize();
    }, 120);
    return () => clearTimeout(t);
  }, [mobileExpanded]);

  useEffect(() => {
    const layer = metroLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!showMetroLines) return;

    const lineSpecs: { key: 'Red' | 'Blue' | 'Green'; color: string }[] = [
      { key: 'Red', color: '#DC2626' },
      { key: 'Blue', color: '#2563EB' },
      { key: 'Green', color: '#16A34A' },
    ];

    for (const spec of lineSpecs) {
      L.polyline(HYDERABAD_METRO.lineCoords[spec.key], {
        color: spec.color,
        weight: 3.5,
        opacity: 0.55,
        dashArray: '6, 5',
      }).addTo(layer);
    }

    for (const station of HYDERABAD_METRO.stations) {
      L.circleMarker([station.lat, station.lng], {
        radius: station.isInterchange ? 5.5 : 3,
        color: '#FFFFFF',
        weight: 1.5,
        fillColor: station.isInterchange
          ? '#111111'
          : station.lines[0] === 'Red'
            ? '#DC2626'
            : station.lines[0] === 'Blue'
              ? '#2563EB'
              : '#16A34A',
        fillOpacity: 0.9,
      })
        .bindTooltip(`${station.name} Metro (${station.lines.join('/')})`, {
          direction: 'top',
        })
        .addTo(layer);
    }
  }, [showMetroLines]);

  // Draw optional shorter-order dashed preview overlay
  useEffect(() => {
    const layer = previewLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!previewCoords || previewCoords.length < 2) return;

    L.polyline(previewCoords, {
      color: '#111111',
      weight: 8,
      opacity: 0.85,
      dashArray: '10, 10',
    }).addTo(layer);

    L.polyline(previewCoords, {
      color: '#D7FF00',
      weight: 4,
      opacity: 1,
      dashArray: '10, 10',
    })
      .bindTooltip('Shorter Order Preview (not applied yet)', { sticky: true })
      .addTo(layer);
  }, [previewCoords]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = routeLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    const boundsPoints: [number, number][] = [];

    route.legs.forEach((leg, i) => {
      if (leg.geometry.length >= 2) {
        L.polyline(leg.geometry, {
          color: LEG_COLORS[i % LEG_COLORS.length],
          weight: 5,
          opacity: 0.95,
        })
          .bindTooltip(
            `Leg ${i + 1}: ${leg.fromName} → ${leg.toName} (${leg.distanceKm.toFixed(1)} km)`,
            { sticky: true }
          )
          .addTo(layer);

        leg.geometry.forEach((pt) => boundsPoints.push(pt));
      }
    });

    stops.forEach((stop, idx) => {
      const letter = getStopLetter(idx);
      const isStart = idx === 0;
      const isEnd = idx === stops.length - 1;
      const bg = isStart ? '#FF4D00' : isEnd ? '#111111' : '#5A5A5A';
      const fg = isStart ? '#111111' : isEnd ? '#D7FF00' : '#FFF4DE';

      const icon = L.divIcon({
        className: 'hyd-stop-marker',
        html: `<div style="width:28px;height:28px;border-radius:9999px;background:${bg};color:${fg};font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;border:2.5px solid #FFF4DE;box-shadow:0 2px 6px rgba(17,17,17,0.45);">${letter}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      L.marker([stop.lat, stop.lng], { icon })
        .bindTooltip(`${letter}: ${stop.name}`, { direction: 'top', offset: [0, -10] })
        .addTo(layer);

      boundsPoints.push([stop.lat, stop.lng]);
    });

    if (boundsPoints.length >= 2) {
      map.fitBounds(boundsPoints, { padding: [36, 36], maxZoom: 14 });
    }
  }, [stops, route]);

  const gmapsUrl = buildGoogleMapsDirectionsUrl(stops);

  return (
    <section
      aria-label="Hyderabad Interactive Route Map"
      className={`overflow-hidden rounded-2xl border-2 ${
        darkMode
          ? 'border-[#FF4D00]/70 bg-[#1A1A1A] shadow-[4px_4px_0px_#FF4D00]'
          : 'border-[#111111] bg-white shadow-[4px_4px_0px_#111111]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111111] bg-[#111111] px-3.5 py-2.5 text-[#FFF4DE]">
        <div className="flex min-w-0 items-center gap-2">
          <MapIcon className="h-4 w-4 shrink-0 text-[#FF4D00]" />
          <span className="truncate text-xs font-extrabold sm:text-sm">
            {isRouting
              ? 'Calculating Hyderabad route...'
              : `${route.totalDistanceKm.toFixed(1)} km · ${route.legs.length} ${
                  route.legs.length === 1 ? 'Leg' : 'Legs'
                }`}
          </span>
          {route.source === 'fallback' && !isRouting && (
            <span className="rounded-full bg-[#D7FF00] px-2 py-0.5 text-[10px] font-extrabold text-[#111111]">
              Est. Road
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <a
            href={gmapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-[#5A5A5A] bg-[#1F1F1F] px-2.5 py-1 text-[11px] font-extrabold text-[#D7FF00] transition hover:border-[#D7FF00]"
          >
            Google Maps
            <ExternalLink className="h-3 w-3" />
          </a>

          <button
            type="button"
            onClick={() => setShowMetroLines((v) => !v)}
            className={`inline-flex min-h-8 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
              showMetroLines
                ? 'bg-[#FF4D00] text-[#111111]'
                : 'bg-[#262626] text-[#FFF4DE]/80 hover:bg-[#333333]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Metro
          </button>

          <button
            type="button"
            onClick={() => setMobileExpanded((v) => !v)}
            className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-[#262626] px-2.5 py-1 text-[11px] font-bold text-[#D7FF00] lg:hidden"
          >
            {mobileExpanded ? (
              <>
                Hide <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Map <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      <div
        className={`relative w-full transition-all ${
          mobileExpanded ? 'h-72 sm:h-80' : 'hidden lg:block lg:h-72 xl:h-80'
        } ${pickingStopIndex !== null ? 'cursor-crosshair' : ''}`}
      >
        <div ref={mapElRef} className="h-full w-full" />

        {showMetroLines && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-[30] flex flex-wrap items-center gap-2.5 rounded-full border border-[#111111] bg-[#FFF4DE]/95 px-3 py-1 text-[11px] font-extrabold text-[#111111] shadow-sm">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-red-600" /> Red
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-blue-600" /> Blue
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-green-600" /> Green
            </span>
            {previewCoords && (
              <span className="flex items-center gap-1 border-l border-[#111111]/25 pl-2">
                <span className="h-2 w-4 rounded-xs bg-[#D7FF00] ring-1 ring-[#111111]" /> Shorter
                Preview
              </span>
            )}
          </div>
        )}
      </div>

      {route.legs.length > 0 && (
        <div
          className={`flex flex-wrap gap-1.5 border-t px-3.5 py-2 text-[11px] font-bold ${
            darkMode
              ? 'border-[#5A5A5A]/30 bg-[#151515] text-[#FFF4DE]/75'
              : 'border-[#111111]/15 bg-[#FFF4DE]/70 text-[#5A5A5A]'
          }`}
        >
          {route.legs.map((leg, idx) => (
            <span
              key={`${leg.fromIndex}-${leg.toIndex}`}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 ${
                darkMode
                  ? 'border-[#5A5A5A]/50 bg-[#222222] text-[#FFF4DE]'
                  : 'border-[#111111]/15 bg-white text-[#111111]'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: LEG_COLORS[idx % LEG_COLORS.length] }}
              />
              {getStopLetter(leg.fromIndex)}→{getStopLetter(leg.toIndex)}:{' '}
              <strong>{leg.distanceKm.toFixed(1)} km</strong>
            </span>
          ))}
        </div>
      )}
    </section>
  );
};
