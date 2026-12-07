'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getBrowserSupabaseClient } from '@bnus/api';
import {
  isLocationStale,
  obfuscateCoordinates,
  type Coordinates,
  type LocationPrecision,
  type PlaceCategory,
  type PlaceStatus,
} from '@bnus/core';
import { useAuth } from '@/providers/AuthProvider';

const DEMO_SPACE_ID = 'spc-bryan-krystal';

export interface FoodPlace {
  id: string;
  name: string;
  category?: PlaceCategory;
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
  myPrecision?: LocationPrecision;
  consentAccepted?: boolean;
  myCoords?: Coordinates | null;
  myUpdatedAt?: string | null;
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
  updatePlace: (id: string, patch: Partial<Omit<FoodPlace, 'id'>>) => void;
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
  const { mode, coupleSpace, user } = useAuth();
  const activeSpaceId = coupleSpace?.id ?? null;
  const userId = user?.id ?? null;

  const [persisted, setPersisted] = useState<MapPersistedState>(() => loadSpaceMapState(activeSpaceId));

  // Policy 3A/5A: Location sharing starts OFF by default for new spaces, and persists once user explicitly enables it
  const [myPrecision, setMyPrecision] = useState<LocationPrecision>(() => persisted.myPrecision ?? 'off');
  const [consentAccepted, setConsentAccepted] = useState<boolean>(() => Boolean(persisted.consentAccepted));
  const [myCoords, setMyCoords] = useState<Coordinates | null>(() => persisted.myCoords ?? null);
  const [myUpdatedAt, setMyUpdatedAt] = useState<string | null>(() => persisted.myUpdatedAt ?? null);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [partnerPrecision, setPartnerPrecision] = useState<LocationPrecision>(
    mode === 'live' ? 'off' : 'exact'
  );
  const [partnerCoords, setPartnerCoords] = useState<Coordinates>(DEFAULT_PARTNER);
  const [partnerUpdatedAt, setPartnerUpdatedAt] = useState<string>(() => new Date().toISOString());

  useEffect(() => {
    const loaded = loadSpaceMapState(activeSpaceId);
    setPersisted(loaded);
    setMyPrecision(loaded.myPrecision ?? 'off');
    setConsentAccepted(Boolean(loaded.consentAccepted || (loaded.myPrecision && loaded.myPrecision !== 'off')));
    setMyCoords(loaded.myPrecision && loaded.myPrecision !== 'off' ? loaded.myCoords ?? null : null);
    setMyUpdatedAt(loaded.myPrecision && loaded.myPrecision !== 'off' ? loaded.myUpdatedAt ?? null : null);
    if (mode === 'live') {
      setPartnerPrecision('off');
    }
  }, [activeSpaceId, mode]);

  const pathname = usePathname();
  const isRouteActive = Boolean(pathname?.startsWith('/map'));

  // Hydrate & subscribe Realtime for location_shares & saved_places in Live Mode when on /map
  const hydrateLiveMap = useCallback(async () => {
    if (mode !== 'live' || !activeSpaceId || !userId) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    const [locRes, placeRes] = await Promise.all([
      client
        .from('location_shares')
        .select('user_id, precision_mode, lat, lng, updated_at')
        .eq('space_id', activeSpaceId),
      client
        .from('saved_places')
        .select('id, name, category, district, lat, lng, status, note, google_maps_url')
        .eq('space_id', activeSpaceId)
        .order('created_at', { ascending: false }),
    ]);

    const myRow = (locRes.data ?? []).find((r) => r.user_id === userId);
    const partnerRow = (locRes.data ?? []).find((r) => r.user_id !== userId);

    if (myRow) {
      const nextPrec = myRow.precision_mode as LocationPrecision;
      const nextCoords = myRow.lat != null && myRow.lng != null ? { lat: myRow.lat, lng: myRow.lng } : null;
      setMyPrecision(nextPrec);
      setMyCoords(nextPrec === 'off' ? null : nextCoords);
      setMyUpdatedAt(nextPrec === 'off' ? null : myRow.updated_at);
      if (nextPrec !== 'off') setConsentAccepted(true);
      setPersisted((prev) => ({
        ...prev,
        myPrecision: nextPrec,
        consentAccepted: prev.consentAccepted || nextPrec !== 'off',
        myCoords: nextPrec === 'off' ? null : nextCoords,
        myUpdatedAt: nextPrec === 'off' ? null : myRow.updated_at,
      }));
    }
    if (partnerRow) {
      setPartnerPrecision(partnerRow.precision_mode as LocationPrecision);
      if (partnerRow.lat != null && partnerRow.lng != null) {
        setPartnerCoords({ lat: partnerRow.lat, lng: partnerRow.lng });
      }
      setPartnerUpdatedAt(partnerRow.updated_at);
    }

    if (placeRes.data) {
      setPersisted((prev) => ({
        ...prev,
        places: placeRes.data.map((p) => ({
          id: p.id,
          name: p.name,
          category: ((p as { category?: string }).category as PlaceCategory) ?? 'food',
          district: p.district ?? '',
          coords: { lat: p.lat, lng: p.lng },
          status: p.status as PlaceStatus,
          note: p.note ?? '',
          googleMapsUrl: p.google_maps_url ?? undefined,
        })),
      }));
    }
  }, [mode, activeSpaceId, userId]);

  useEffect(() => {
    if (mode !== 'live' || !activeSpaceId || !userId || !isRouteActive) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    void hydrateLiveMap();

    const channel = client
      .channel(`bnus-map-${activeSpaceId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'location_shares', filter: `space_id=eq.${activeSpaceId}` },
        () => {
          void hydrateLiveMap();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'saved_places', filter: `space_id=eq.${activeSpaceId}` },
        () => {
          void hydrateLiveMap();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [mode, activeSpaceId, userId, isRouteActive, hydrateLiveMap]);

  useEffect(() => {
    if (!activeSpaceId) return;
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem(`bnus-map-state-${activeSpaceId}`, JSON.stringify(persisted));
    }
  }, [activeSpaceId, persisted]);

  const syncLocationToSupabase = useCallback(
    (precision: LocationPrecision, coords: Coordinates | null) => {
      if (mode !== 'live' || !activeSpaceId) return;
      const client = getBrowserSupabaseClient();
      if (!client) return;
      void client
        .rpc('set_location_sharing', {
          target_space_id: activeSpaceId,
          new_precision: precision,
          new_lat: precision === 'off' ? null : coords?.lat ?? null,
          new_lng: precision === 'off' ? null : coords?.lng ?? null,
        })
        .then(() => {});
    },
    [mode, activeSpaceId]
  );

  const setMySharingMode = useCallback(
    (nextMode: LocationPrecision, withConsent = false) => {
      setGpsError(null);
      if (nextMode === 'off') {
        // Policy 5A: immediately wipe coordinates when turned off
        setMyPrecision('off');
        setMyCoords(null);
        setMyUpdatedAt(null);
        setPersisted((prev) => ({
          ...prev,
          myPrecision: 'off',
          myCoords: null,
          myUpdatedAt: null,
        }));
        syncLocationToSupabase('off', null);
        return;
      }
      if (withConsent) setConsentAccepted(true);
      setMyPrecision(nextMode);
      const base = myCoords ?? DEFAULT_Q7;
      const nextCoords = nextMode === 'approximate' ? obfuscateCoordinates(base, 500) : base;
      const nowIso = new Date().toISOString();
      setMyCoords(nextCoords);
      setMyUpdatedAt(nowIso);
      setPersisted((prev) => ({
        ...prev,
        myPrecision: nextMode,
        consentAccepted: prev.consentAccepted || withConsent || true,
        myCoords: nextCoords,
        myUpdatedAt: nowIso,
      }));
      syncLocationToSupabase(nextMode, nextCoords);
    },
    [myCoords, syncLocationToSupabase]
  );

  const refreshBrowserGps = useCallback(() => {
    setGpsError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const raw: Coordinates = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const nextCoords = myPrecision === 'approximate' ? obfuscateCoordinates(raw, 500) : raw;
        setMyCoords(nextCoords);
        setMyUpdatedAt(new Date().toISOString());
        syncLocationToSupabase(myPrecision, nextCoords);
      },
      () => {
        setGpsError('Bạn chưa cấp quyền vị trí trên trình duyệt. Hãy bật quyền GPS trong cài đặt trình duyệt rồi thử lại.');
      },
      { enableHighAccuracy: myPrecision === 'exact', timeout: 8000 }
    );
  }, [myPrecision, syncLocationToSupabase]);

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

  const addPlace = useCallback(
    (input: Omit<FoodPlace, 'id'>) => {
      const tempId = `pl-${Date.now()}`;
      const created: FoodPlace = { ...input, id: tempId };
      setPersisted((prev) => ({ ...prev, places: [created, ...prev.places] }));
      if (mode === 'live' && activeSpaceId && user) {
        const client = getBrowserSupabaseClient();
        void client
          ?.from('saved_places')
          .insert({
            space_id: activeSpaceId,
            name: input.name,
            category: input.category ?? 'food',
            district: input.district,
            lat: input.coords.lat,
            lng: input.coords.lng,
            status: input.status,
            note: input.note,
            google_maps_url: input.googleMapsUrl ?? null,
            created_by: user.id,
          })
          .select('id')
          .maybeSingle()
          .then(({ data: inserted }) => {
            if (inserted?.id) {
              setPersisted((prev) => ({
                ...prev,
                places: prev.places.map((p) => (p.id === tempId ? { ...p, id: inserted.id } : p)),
              }));
            }
          });
      }
      return created;
    },
    [mode, activeSpaceId, user]
  );

  const updatePlace = useCallback(
    (id: string, patch: Partial<Omit<FoodPlace, 'id'>>) => {
      setPersisted((prev) => ({
        ...prev,
        places: prev.places.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      if (mode === 'live' && !id.startsWith('pl-')) {
        const client = getBrowserSupabaseClient();
        const dbPatch: Record<string, unknown> = {};
        if (patch.name !== undefined) dbPatch.name = patch.name;
        if (patch.category !== undefined) dbPatch.category = patch.category;
        if (patch.district !== undefined) dbPatch.district = patch.district;
        if (patch.note !== undefined) dbPatch.note = patch.note;
        if (patch.status !== undefined) dbPatch.status = patch.status;
        if (patch.googleMapsUrl !== undefined) dbPatch.google_maps_url = patch.googleMapsUrl;
        if (patch.coords !== undefined) {
          dbPatch.lat = patch.coords.lat;
          dbPatch.lng = patch.coords.lng;
        }
        if (Object.keys(dbPatch).length > 0) {
          void client?.from('saved_places').update(dbPatch).eq('id', id).then(() => {});
        }
      }
    },
    [mode]
  );

  const togglePlaceStatus = useCallback(
    (id: string) => {
      let nextStatus: PlaceStatus = 'tried';
      setPersisted((prev) => ({
        ...prev,
        places: prev.places.map((p) => {
          if (p.id !== id) return p;
          nextStatus = p.status === 'want' ? 'tried' : 'want';
          return { ...p, status: nextStatus };
        }),
      }));
      if (mode === 'live' && !id.startsWith('pl-')) {
        const client = getBrowserSupabaseClient();
        void client?.from('saved_places').update({ status: nextStatus }).eq('id', id).then(() => {});
      }
    },
    [mode]
  );

  const deletePlace = useCallback(
    (id: string) => {
      setPersisted((prev) => ({
        ...prev,
        places: prev.places.filter((p) => p.id !== id),
      }));
      if (mode === 'live' && !id.startsWith('pl-')) {
        const client = getBrowserSupabaseClient();
        void client?.from('saved_places').delete().eq('id', id).then(() => {});
      }
    },
    [mode]
  );

  const partnerIsStale = isLocationStale(partnerUpdatedAt, Date.now(), 30);
  const referenceCoords = myCoords ?? DEFAULT_Q7;

  return (
    <MapContext.Provider
      value={{
        myPrecision,
        consentAccepted,
        myCoords,
        myUpdatedAt,
        partnerPrecision,
        partnerCoords,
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
        updatePlace,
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
