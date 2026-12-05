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
  partnerCoords: Coordinates;
  partnerIsStale: boolean;
  showDistanceLine: boolean;
  places: FoodPlace[];
  selectedPlaceId: string | null;
  pickMode: boolean;
  onSelectPlace: (id: string) => void;
  onPickCoords: (coords: Coordinates) => void;
  mapRefOut?: React.MutableRefObject<{ zoomIn: () => void; zoomOut: () => void; flyTo: (c: Coordinates) => void } | null>;
}

export function BnusMapCanvas({
  theme,
  center,
  myCoords,
  myPrecision,
  partnerCoords,
  partnerIsStale,
  showDistanceLine,
  places,
  selectedPlaceId,
  pickMode,
  onSelectPlace,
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

        // Partner marker (Minh Thu / Krystal)
        const partnerEl = document.createElement('div');
        partnerEl.className =
          'rounded-full border-2 border-white bg-[#FF7FA3] px-3 py-1 text-xs font-extrabold text-white shadow-md';
        partnerEl.textContent = partnerIsStale ? 'Minh Thư · Gần nhất' : 'Minh Thư · Live';
        markers.push(
          new maplibregl.Marker({ element: partnerEl })
            .setLngLat([partnerCoords.lng, partnerCoords.lat])
            .addTo(map)
        );

        // My marker (only when sharing is enabled)
        if (myCoords && myPrecision !== 'off') {
          const meEl = document.createElement('div');
          meEl.className =
            'rounded-full border-2 border-white bg-[#075BEE] px-3 py-1 text-xs font-extrabold text-white shadow-md';
          meEl.textContent = myPrecision === 'approximate' ? 'Quang Trí (~500m)' : 'Quang Trí (GPS)';
          markers.push(
            new maplibregl.Marker({ element: meEl }).setLngLat([myCoords.lng, myCoords.lat]).addTo(map)
          );
        }

        // Saved food place markers
        places.forEach((p) => {
          const el = document.createElement('button');
          el.type = 'button';
          const isSelected = p.id === selectedPlaceId;
          el.className = `cursor-pointer rounded-full border-2 px-2.5 py-1 text-[11px] font-bold shadow-md transition-transform ${
            p.status === 'tried'
              ? 'border-emerald-500 bg-white text-[#152C49]'
              : 'border-amber-500 bg-white text-[#152C49]'
          } ${isSelected ? 'scale-110 ring-4 ring-[#08C9E8]/40' : ''}`;
          el.textContent = p.name;
          el.onclick = () => onSelectPlace(p.id);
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
    partnerCoords.lat,
    partnerCoords.lng,
    partnerIsStale,
    showDistanceLine,
    places,
    selectedPlaceId,
    onSelectPlace,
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
