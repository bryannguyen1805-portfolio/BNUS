'use client';

import React, { useEffect, useRef } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { formatDistance, haversineMeters, type Coordinates } from '@bnus/core';
import type { FoodPlace } from '@/providers/MapProvider';

export interface BnusMapCanvasProps {
  theme: 'light' | 'dark';
  center: Coordinates;
  myCoords: Coordinates | null;
  myPrecision: 'off' | 'approximate' | 'exact';
  myAvatarUrl?: string | null;
  partnerCoords: Coordinates;
  partnerIsStale: boolean;
  partnerAvatarUrl?: string | null;
  showDistanceLine: boolean;
  places: FoodPlace[];
  selectedPlaceId: string | null;
  pickMode: boolean;
  onSelectPlace: (id: string) => void;
  onDismissPlace?: () => void;
  onPickCoords: (coords: Coordinates) => void;
  mapRefOut?: React.MutableRefObject<{ zoomIn: () => void; zoomOut: () => void; flyTo: (c: Coordinates) => void } | null>;
}

export function BnusMapCanvas({
  theme,
  center,
  myCoords,
  myPrecision,
  myAvatarUrl,
  partnerCoords,
  partnerIsStale,
  partnerAvatarUrl,
  showDistanceLine,
  places,
  selectedPlaceId,
  pickMode,
  onSelectPlace,
  onDismissPlace,
  onPickCoords,
  mapRefOut,
}: BnusMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pickModeRef = useRef(pickMode);
  pickModeRef.current = pickMode;

  useEffect(() => {
    let active = true;
    let mapInstance: import('maplibre-gl').Map | null = null;
    const markers: import('maplibre-gl').Marker[] = [];

    async function mountMap() {
      if (!containerRef.current || typeof window === 'undefined') return;
      const maplibregl = (await import('maplibre-gl')).default;
      if (!active || !containerRef.current) return;

      const styleUrl =
        theme === 'dark'
          ? 'https://tiles.openfreemap.org/styles/dark'
          : 'https://tiles.openfreemap.org/styles/positron';

      const map = new maplibregl.Map({
        container: containerRef.current,
        style: styleUrl,
        center: [center.lng, center.lat],
        zoom: 13.8,
        attributionControl: false,
      });
      mapInstance = map;

      if (mapRefOut) {
        mapRefOut.current = {
          zoomIn: () => map.zoomIn(),
          zoomOut: () => map.zoomOut(),
          flyTo: (c: Coordinates) => map.flyTo({ center: [c.lng, c.lat], zoom: 15, duration: 550 }),
        };
      }

      map.on('click', (e) => {
        if (pickModeRef.current) {
          onPickCoords({
            lat: Number(e.lngLat.lat.toFixed(5)),
            lng: Number(e.lngLat.lng.toFixed(5)),
          });
        } else {
          onDismissPlace?.();
        }
      });

      map.on('load', () => {
        if (!active) return;

        // Optional dashed distance line ONLY when user enabled toggle AND both partners share location
        if (showDistanceLine && myCoords && myPrecision !== 'off') {
          map.addSource('bnus-distance-line', {
            type: 'geojson',
            data: {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: [
                  [myCoords.lng, myCoords.lat],
                  [partnerCoords.lng, partnerCoords.lat],
                ],
              },
            },
          });
          map.addLayer({
            id: 'bnus-distance-line-layer',
            type: 'line',
            source: 'bnus-distance-line',
            paint: {
              'line-color': '#FF7FA3',
              'line-width': 3,
              'line-dasharray': [2, 2],
            },
          });

          const midCoords: [number, number] = [
            (myCoords.lng + partnerCoords.lng) / 2,
            (myCoords.lat + partnerCoords.lat) / 2,
          ];
          const distLabel = formatDistance(haversineMeters(myCoords, partnerCoords));
          const midEl = document.createElement('div');
          midEl.className =
            'rounded-full border-2 border-white bg-[#075BEE] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-md';
          midEl.textContent = distLabel;
          markers.push(new maplibregl.Marker({ element: midEl }).setLngLat(midCoords).addTo(map));
        }

        function createAvatarPin(opts: {
          avatarUrl?: string | null;
          initials: string;
          ringColor: string;
          bgGradient: string;
          statusDotColor: string;
          caption: string;
        }) {
          const wrap = document.createElement('div');
          wrap.className = 'flex flex-col items-center';

          const circle = document.createElement('div');
          circle.className =
            'relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-[3px] text-xs font-extrabold text-white shadow-lg';
          circle.style.borderColor = opts.ringColor;
          circle.style.background = opts.bgGradient;

          if (opts.avatarUrl) {
            const img = document.createElement('img');
            img.src = opts.avatarUrl;
            img.alt = opts.caption;
            img.className = 'h-full w-full object-cover';
            circle.appendChild(img);
          } else {
            circle.textContent = opts.initials;
          }

          const dot = document.createElement('span');
          dot.className = 'absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white';
          dot.style.background = opts.statusDotColor;
          circle.appendChild(dot);

          const label = document.createElement('span');
          label.className =
            'mt-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-[#152C49] shadow-sm';
          label.textContent = opts.caption;

          wrap.appendChild(circle);
          wrap.appendChild(label);
          return wrap;
        }

        // Partner Avatar Pin (Minh Thu / Krystal)
        const partnerEl = createAvatarPin({
          avatarUrl: partnerAvatarUrl,
          initials: 'MT',
          ringColor: '#FF7FA3',
          bgGradient: 'linear-gradient(135deg, #FF7FA3, #F43F5E)',
          statusDotColor: partnerIsStale ? '#F59E0B' : '#10B981',
          caption: partnerIsStale ? 'Gần nhất' : 'Live',
        });
        markers.push(
          new maplibregl.Marker({ element: partnerEl })
            .setLngLat([partnerCoords.lng, partnerCoords.lat])
            .addTo(map)
        );

        // My Avatar Pin (only when sharing is enabled)
        if (myCoords && myPrecision !== 'off') {
          const meEl = createAvatarPin({
            avatarUrl: myAvatarUrl,
            initials: 'QT',
            ringColor: '#08C9E8',
            bgGradient: 'linear-gradient(135deg, #08C9E8, #075BEE)',
            statusDotColor: '#08C9E8',
            caption: myPrecision === 'approximate' ? '~500m' : 'GPS',
          });
          markers.push(
            new maplibregl.Marker({ element: meEl }).setLngLat([myCoords.lng, myCoords.lat]).addTo(map)
          );
        }

        // Compact food place markers (clean dot pins by default; expand name pill only when selected)
        places.forEach((p) => {
          const el = document.createElement('button');
          el.type = 'button';
          el.title = p.name;
          el.setAttribute('aria-label', p.name);
          const isSelected = p.id === selectedPlaceId;
          if (isSelected) {
            el.className = `cursor-pointer rounded-full border-2 px-2.5 py-1 text-[11px] font-bold shadow-md transition-transform scale-105 ring-4 ring-[#08C9E8]/35 ${
              p.status === 'tried'
                ? 'border-emerald-500 bg-white text-[#152C49]'
                : 'border-amber-500 bg-white text-[#152C49]'
            }`;
            el.textContent = p.name;
          } else {
            el.className = `flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-2 border-white shadow-md transition-transform hover:scale-125 ${
              p.status === 'tried' ? 'bg-emerald-500' : 'bg-amber-500'
            }`;
            const innerDot = document.createElement('span');
            innerDot.className = 'h-2 w-2 rounded-full bg-white';
            el.appendChild(innerDot);
          }
          el.onclick = (ev) => {
            ev.stopPropagation();
            onSelectPlace(p.id);
          };
          markers.push(new maplibregl.Marker({ element: el }).setLngLat([p.coords.lng, p.coords.lat]).addTo(map));
        });
      });
    }

    void mountMap();

    return () => {
      active = false;
      markers.forEach((m) => m.remove());
      if (mapInstance) mapInstance.remove();
    };
  }, [
    theme,
    center.lat,
    center.lng,
    myCoords,
    myPrecision,
    myAvatarUrl,
    partnerCoords.lat,
    partnerCoords.lng,
    partnerIsStale,
    partnerAvatarUrl,
    showDistanceLine,
    places,
    selectedPlaceId,
    onSelectPlace,
    onDismissPlace,
    onPickCoords,
    mapRefOut,
  ]);

  return (
    <div
      ref={containerRef}
      className={`h-full w-full rounded-3xl ${pickMode ? 'cursor-crosshair' : ''}`}
      data-testid="bnus-maplibre-canvas"
    />
  );
}
