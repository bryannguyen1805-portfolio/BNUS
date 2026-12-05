'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  isLocationStale,
  obfuscateCoordinates,
  type Coordinates,
  type LocationPrecision,
  type PlaceStatus,
} from '@bnus/core';
import { useAuth } from '@/providers/AuthProvider';

const DEMO_SPACE_ID = 'spc-bryan-krystal';

export interface FoodPlace {
  id: string;
  name: string;
  district: string;
  coords: Coordinates;
  status: PlaceStatus;
  note: string;
  googleMapsUrl?: string;
}

const INITIAL_PLACES: FoodPlace[] = [
  {
    id: 'pl-1',
    name: "Pizza 4P's Phú Mỹ Hưng",
    district: 'Quận 7',
    coords: { lat: 10.7289, lng: 106.7186 },
    status: 'tried',
    note: 'Burrata Parma Ham chân ái của Quang Trí & Minh Thư.',
  },
  {
    id: 'pl-2',
    name: 'The Running Bean Crescent',
    district: 'Quận 7',
    coords: { lat: 10.7271, lng: 106.7224 },
    status: 'tried',
    note: 'View hồ Bán Nguyệt buổi chiều siêu chill.',
  },
  {
    id: 'pl-3',
    name: 'Lẩu Bò Nhà Gỗ Q7',
    district: 'Quận 7',
    coords: { lat: 10.7332, lng: 106.7138 },
    status: 'want',
    note: 'Để dành tối mưa Quận 7 đi ăn nóng hổi.',
  },
  {
    id: 'pl-4',
    name: 'Dimsum Bảo Ký',
    district: 'Quận 5',
    coords: { lat: 10.7541, lng: 106.6634 },
    status: 'want',
    note: 'Há cảo tôm & chân gà tàu xì rất đáng thử khi đi date Quận 5.',
  },
  {
    id: 'pl-5',
    name: 'Chè Hà Ký',
    district: 'Quận 5',
    coords: { lat: 10.753, lng: 106.6672 },
    status: 'tried',
    note: 'Chè hột gà trà & quy linh cao ngon đỉnh.',
  },
];

interface MapPersistedState {
  places: FoodPlace[];
  showDistanceLine: boolean;
}

interface MapContextValue {
  myPrecision: LocationPrecision;
  consentAccepted: boolean;
  myCoords: Coordinates | null;
  myUpdatedAt: string | null;
  partnerPrecision: LocationPrecision;
  partnerCoords: Coordinates;
  partnerUpdatedAt: string;
  partnerIsStale: boolean;
  referenceCoords: Coordinates;
  showDistanceLine: boolean;
  gpsError: string | null;
  places: FoodPlace[];
  setMySharingMode: (mode: LocationPrecision, withConsent?: boolean) => void;
  setShowDistanceLine: (next: boolean) => void;
  togglePartnerStaleDemo: () => void;
  refreshBrowserGps: () => void;
  addPlace: (input: Omit<FoodPlace, 'id'>) => FoodPlace;
  togglePlaceStatus: (id: string) => void;
  deletePlace: (id: string) => void;
}

const DEFAULT_Q7: Coordinates = { lat: 10.7295, lng: 106.7195 };
const DEFAULT_PARTNER: Coordinates = { lat: 10.7368, lng: 106.7248 };

const MapContext = createContext<MapContextValue | null>(null);

function loadSpaceMapState(spaceId: string | null): MapPersistedState {
  if (!spaceId) return { places: [], showDistanceLine: true };
  const key = `bnus-map-state-${spaceId}`;
  if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as MapPersistedState;
    } catch {
      // ignore invalid local cache
    }
  }
  return {
    places: spaceId === DEMO_SPACE_ID ? INITIAL_PLACES : [],
    showDistanceLine: true,
  };
}

export function MapProvider({ children }: { children: React.ReactNode }) {
  const { coupleSpace } = useAuth();
  const activeSpaceId = coupleSpace?.id ?? null;

  // Policy 3A/5A: Location sharing ALWAYS starts OFF by default
  const [myPrecision, setMyPrecision] = useState<LocationPrecision>('off');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [myCoords, setMyCoords] = useState<Coordinates | null>(null);
  const [myUpdatedAt, setMyUpdatedAt] = useState<string | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [partnerUpdatedAt, setPartnerUpdatedAt] = useState<string>(() => new Date().toISOString());
  const [persisted, setPersisted] = useState<MapPersistedState>(() => loadSpaceMapState(activeSpaceId));

  useEffect(() => {
    setPersisted(loadSpaceMapState(activeSpaceId));
    setMyPrecision('off');
    setMyCoords(null);
    setMyUpdatedAt(null);
  }, [activeSpaceId]);

  useEffect(() => {
    if (!activeSpaceId) return;
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem(`bnus-map-state-${activeSpaceId}`, JSON.stringify(persisted));
    }
  }, [activeSpaceId, persisted]);

  const setMySharingMode = useCallback((mode: LocationPrecision, withConsent = false) => {
    setGpsError(null);
    if (mode === 'off') {
      // Policy 5A: immediately wipe coordinates when turned off
      setMyPrecision('off');
      setMyCoords(null);
      setMyUpdatedAt(null);
      return;
    }
    if (withConsent) setConsentAccepted(true);
    setMyPrecision(mode);
    const base = DEFAULT_Q7;
    setMyCoords(mode === 'approximate' ? obfuscateCoordinates(base, 500) : base);
    setMyUpdatedAt(new Date().toISOString());
  }, []);

  const refreshBrowserGps = useCallback(() => {
    setGpsError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const raw: Coordinates = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setMyCoords(myPrecision === 'approximate' ? obfuscateCoordinates(raw, 500) : raw);
        setMyUpdatedAt(new Date().toISOString());
      },
      () => {
        setGpsError('Bạn chưa cấp quyền vị trí trên trình duyệt. Hãy bật quyền GPS trong cài đặt trình duyệt rồi thử lại.');
      },
      { enableHighAccuracy: myPrecision === 'exact', timeout: 8000 }
    );
  }, [myPrecision]);

  const setShowDistanceLine = useCallback((next: boolean) => {
    setPersisted((prev) => ({ ...prev, showDistanceLine: next }));
  }, []);

  const togglePartnerStaleDemo = useCallback(() => {
    setPartnerUpdatedAt((prev) =>
      isLocationStale(prev, Date.now(), 30)
        ? new Date().toISOString()
        : new Date(Date.now() - 42 * 60 * 1000).toISOString()
    );
  }, []);

  const addPlace = useCallback((input: Omit<FoodPlace, 'id'>) => {
    const created: FoodPlace = { ...input, id: `pl-${Date.now()}` };
    setPersisted((prev) => ({ ...prev, places: [created, ...prev.places] }));
    return created;
  }, []);

  const togglePlaceStatus = useCallback((id: string) => {
    setPersisted((prev) => ({
      ...prev,
      places: prev.places.map((p) =>
        p.id === id ? { ...p, status: p.status === 'want' ? 'tried' : 'want' } : p
      ),
    }));
  }, []);

  const deletePlace = useCallback((id: string) => {
    setPersisted((prev) => ({
      ...prev,
      places: prev.places.filter((p) => p.id !== id),
    }));
  }, []);

  const partnerIsStale = isLocationStale(partnerUpdatedAt, Date.now(), 30);
  const referenceCoords = myCoords ?? DEFAULT_Q7;

  return (
    <MapContext.Provider
      value={{
        myPrecision,
        consentAccepted,
        myCoords,
        myUpdatedAt,
        partnerPrecision: 'exact',
        partnerCoords: DEFAULT_PARTNER,
        partnerUpdatedAt,
        partnerIsStale,
        referenceCoords,
        showDistanceLine: persisted.showDistanceLine,
        gpsError,
        places: persisted.places,
        setMySharingMode,
        setShowDistanceLine,
        togglePartnerStaleDemo,
        refreshBrowserGps,
        addPlace,
        togglePlaceStatus,
        deletePlace,
      }}
    >
      {children}
    </MapContext.Provider>
  );
}

export function useMapData(): MapContextValue {
  const ctx = useContext(MapContext);
  if (!ctx) throw new Error('useMapData must be used within MapProvider');
  return ctx;
}
