'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Crosshair,
  Dices,
  ExternalLink,
  Heart,
  Link2,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  Plus,
  Route,
  ShieldCheck,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  buildGoogleMapsDirectionsUrl,
  calculateDaysTogether,
  formatDistance,
  haversineMeters,
  parseGoogleMapsCoords,
  type Coordinates,
  type LocationPrecision,
  type PlaceStatus,
} from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { BnusMapCanvas, type MapController } from '@/components/map/BnusMapCanvas';
import { useTheme } from '@/providers/ThemeProvider';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useMapData } from '@/providers/MapProvider';
import { useCoupleData } from '@/providers/CoupleDataProvider';
import { useRituals } from '@/providers/RitualsProvider';
import { CoupleSpaceGate } from '@/components/auth/CoupleSpaceGate';

function getInitials(name?: string | null, fallback = 'BN'): string {
  if (!name) return fallback;
  const cleaned = name.replace(/\([^)]*\)/g, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function MapPage() {
  const { resolvedTheme } = useTheme();
  const { locale, t } = useI18n();
  const { user, partner } = useAuth();
  const { startDate, myAvatarUrl, partnerAvatarUrl } = useCoupleData();
  const { sendTactilePulse } = useRituals();
  const {
    myPrecision,
    consentAccepted,
    myCoords,
    partnerCoords,
    partnerIsStale,
    referenceCoords,
    showDistanceLine,
    gpsError,
    places,
    setMySharingMode,
    setShowDistanceLine,
    refreshBrowserGps,
    addPlace,
    togglePlaceStatus,
    deletePlace,
  } = useMapData();

  const mapControllerRef = useRef<MapController | null>(null);

  const [pendingConsentMode, setPendingConsentMode] = useState<LocationPrecision | null>(null);
  const [foodFilter, setFoodFilter] = useState<'all' | PlaceStatus>('all');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [partnerFocused, setPartnerFocused] = useState(false);
  const [fullMap, setFullMap] = useState(false);

  const myDisplayName = user?.displayName ?? 'Quang Trí';
  const partnerDisplayName = partner?.displayName ?? 'Minh Thư';
  const myInitials = getInitials(myDisplayName, 'QT');
  const partnerInitials = getInitials(partnerDisplayName, 'MT');

  function focusPartnerOnMap() {
    setSelectedPlaceId(null);
    setPartnerFocused(true);
    mapControllerRef.current?.flyTo(partnerCoords, { zoom: 16.5, pitch: 42 });
  }

  function focusMeOnMap() {
    if (!myCoords || myPrecision === 'off') return;
    setSelectedPlaceId(null);
    setPartnerFocused(false);
    mapControllerRef.current?.flyTo(myCoords, { zoom: 16.2, pitch: 36 });
  }

  // Add new food pin form
  const [showPinForm, setShowPinForm] = useState(false);
  const [pickedSpot, setPickedSpot] = useState<{ id: string; name: string; district: string } | null>(null);
  const [pinName, setPinName] = useState('');
  const [pinDistrict, setPinDistrict] = useState('Quận 7');
  const [pinNote, setPinNote] = useState('');
  const [pinLink, setPinLink] = useState('');
  const [pinCoords, setPinCoords] = useState<Coordinates>(referenceCoords);
  const [linkStatus, setLinkStatus] = useState<string | null>(null);

  const sortedPlaces = useMemo(() => {
    return places
      .map((p) => ({
        ...p,
        dist: haversineMeters(referenceCoords, p.coords),
      }))
      .filter((p) => foodFilter === 'all' || p.status === foodFilter)
      .sort((a, b) => a.dist - b.dist);
  }, [places, referenceCoords, foodFilter]);

  const selectedPlace = selectedPlaceId
    ? sortedPlaces.find((p) => p.id === selectedPlaceId) ?? null
    : null;
  const daysTogether = calculateDaysTogether(startDate, new Date().toISOString().slice(0, 10));

  function handleModeClick(mode: LocationPrecision) {
    if (mode === 'off') {
      setMySharingMode('off');
      return;
    }
    if (!consentAccepted) {
      setPendingConsentMode(mode);
      return;
    }
    setMySharingMode(mode);
  }

  async function handleResolveLink() {
    setLinkStatus(null);
    const direct = parseGoogleMapsCoords(pinLink);
    if (direct) {
      setPinCoords(direct);
      setLinkStatus(
        locale === 'vi'
          ? `Đã tách tọa độ: ${direct.lat}, ${direct.lng}`
          : `Parsed coordinates: ${direct.lat}, ${direct.lng}`
      );
      return;
    }
    try {
      const res = await fetch('/api/places/resolve-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: pinLink }),
      });
      const data = (await res.json()) as { ok: boolean; coords?: Coordinates; error?: string };
      if (data.ok && data.coords) {
        setPinCoords(data.coords);
        setLinkStatus(`OK: ${data.coords.lat}, ${data.coords.lng}`);
      } else {
        setLinkStatus(data.error ?? 'Could not parse link');
      }
    } catch {
      setLinkStatus('Network error resolving link');
    }
  }

  function handleSavePlace(e: React.FormEvent) {
    e.preventDefault();
    if (!pinName.trim()) return;
    const created = addPlace({
      name: pinName.trim(),
      district: pinDistrict.trim() || 'TP.HCM',
      coords: pinCoords,
      status: 'want',
      note: pinNote.trim(),
      googleMapsUrl: pinLink.trim() || undefined,
    });
    setSelectedPlaceId(created.id);
    setPinName('');
    setPinNote('');
    setPinLink('');
    setShowPinForm(false);
    setLinkStatus(null);
    mapControllerRef.current?.flyTo(created.coords);
  }

  return (
    <CoupleSpaceGate>
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
      {/* Left 4-col Controls + Nearby Saved Food Spots (below map on Mobile) */}
      <div className="order-2 space-y-5 lg:order-1 lg:col-span-4">
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#08C9E8]" />
              <h2 className="text-sm font-bold text-[var(--text-primary)]">{t.map.sharingTitle}</h2>
            </div>
            <Badge tone={myPrecision === 'off' ? 'neutral' : 'cyan'}>
              {myPrecision === 'off'
                ? t.map.modeOff
                : myPrecision === 'approximate'
                  ? t.map.modeApprox
                  : t.map.modeExact}
            </Badge>
          </div>

          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1.5">
            {(['off', 'approximate', 'exact'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => handleModeClick(mode)}
                className={`cursor-pointer rounded-xl px-2 py-2 text-xs font-bold transition-all ${
                  myPrecision === mode
                    ? 'bg-[var(--bg-surface)] text-[#075BEE] shadow-sm dark:text-[#08C9E8]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {mode === 'off' ? t.map.modeOff : mode === 'approximate' ? t.map.modeApprox : t.map.modeExact}
              </button>
            ))}
          </div>

          <p className="text-xs leading-relaxed text-[var(--text-muted)]">{t.map.privacyNote}</p>

          {/* Optional Distance Line Toggle (User-requested optional feature) */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
              <Route className="h-4 w-4 text-[#FF7FA3]" />
              <span>{locale === 'vi' ? 'Đường nối khoảng cách (khi cả 2 bật)' : 'Distance line (when both share)'}</span>
            </div>
            <Switch
              checked={showDistanceLine}
              onChange={setShowDistanceLine}
              ariaLabel="Toggle distance line"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="soft" size="sm" className="w-full" onClick={refreshBrowserGps}>
              <Crosshair className="h-3.5 w-3.5" />
              {locale === 'vi' ? 'Cập nhật vị trí GPS hiện tại' : 'Update Current GPS'}
            </Button>
          </div>

          {gpsError && (
            <p role="alert" className="rounded-xl bg-amber-500/12 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
              {gpsError}
            </p>
          )}
        </Card>

        {/* Nearby Saved Food Spots */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UtensilsCrossed className="h-4 w-4 text-[#FF7FA3]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">{t.map.savedPlacesTitle}</h3>
            </div>
            <div className="flex items-center gap-1.5">
              {places.length > 0 && (
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() => {
                    const pool = places.filter((p) => p.status === 'want');
                    const source = pool.length > 0 ? pool : places;
                    const chosen = source[Math.floor(Math.random() * source.length)];
                    if (chosen) {
                      setPickedSpot({ id: chosen.id, name: chosen.name, district: chosen.district });
                      setSelectedPlaceId(chosen.id);
                      setPartnerFocused(false);
                      mapControllerRef.current?.flyTo(chosen.coords, { zoom: 16, pitch: 36 });
                    }
                  }}
                >
                  <Dices className="h-3.5 w-3.5 text-[#FF7FA3]" />
                  {locale === 'vi' ? 'Ăn gì?' : 'Pick 1'}
                </Button>
              )}
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setPinCoords(referenceCoords);
                  setShowPinForm((v) => !v);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                {t.map.pinNewPlace}
              </Button>
            </div>
          </div>

          {pickedSpot && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#FF7FA3]/40 bg-[#FF7FA3]/10 px-3.5 py-2.5 text-xs">
              <span className="font-bold text-[var(--text-primary)]">
                {locale === 'vi'
                  ? `Hôm nay mình đi: ${pickedSpot.name}${pickedSpot.district ? ` (${pickedSpot.district})` : ''}!`
                  : `Tonight's pick: ${pickedSpot.name}${pickedSpot.district ? ` (${pickedSpot.district})` : ''}!`}
              </span>
              <button
                type="button"
                onClick={() => setPickedSpot(null)}
                className="cursor-pointer text-[11px] font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                ✕
              </button>
            </div>
          )}

          {showPinForm && (
            <form
              onSubmit={handleSavePlace}
              className="space-y-3 rounded-2xl border border-[#08C9E8]/40 bg-[var(--bg-subtle)] p-3.5"
            >
              <p className="text-[11px] font-semibold text-[#075BEE] dark:text-[#08C9E8]">
                {locale === 'vi'
                  ? 'Mẹo: Bạn có thể click thẳng lên bản đồ bên phải hoặc dán link Google Maps!'
                  : 'Tip: Click anywhere on the map or paste a Google Maps link!'}
              </p>
              <input
                aria-label="Place name"
                required
                value={pinName}
                onChange={(e) => setPinName(e.target.value)}
                placeholder={locale === 'vi' ? 'Tên quán ngon...' : 'Food spot name...'}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  aria-label="District"
                  value={pinDistrict}
                  onChange={(e) => setPinDistrict(e.target.value)}
                  placeholder="Quận 7 / Quận 5"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
                <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-[11px] text-[var(--text-muted)]">
                  {pinCoords.lat.toFixed(4)}, {pinCoords.lng.toFixed(4)}
                </div>
              </div>
              <div className="flex gap-1.5">
                <input
                  aria-label="Google Maps link"
                  value={pinLink}
                  onChange={(e) => setPinLink(e.target.value)}
                  placeholder="https://maps.app.goo.gl/..."
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
                <Button type="button" variant="soft" size="sm" onClick={() => void handleResolveLink()}>
                  <Link2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              {linkStatus && <p className="text-[11px] font-semibold text-[#075BEE] dark:text-[#08C9E8]">{linkStatus}</p>}
              <input
                aria-label="Place note"
                value={pinNote}
                onChange={(e) => setPinNote(e.target.value)}
                placeholder={locale === 'vi' ? 'Ghi chú món ngon...' : 'Shared note...'}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="soft" size="sm" onClick={() => setShowPinForm(false)}>
                  {t.common.cancel}
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  {t.common.confirm}
                </Button>
              </div>
            </form>
          )}

          <div className="flex gap-1.5">
            {(
              [
                { id: 'all', label: locale === 'vi' ? 'Tất cả' : 'All' },
                { id: 'want', label: t.map.statusWant },
                { id: 'tried', label: t.map.statusTried },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFoodFilter(f.id)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-all ${
                  foodFilter === f.id
                    ? 'border-[#075BEE] bg-[#075BEE] text-white'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
            {sortedPlaces.map((spot) => {
              const isSelected = selectedPlace?.id === spot.id;
              return (
                <div
                  key={spot.id}
                  onClick={() => {
                    setSelectedPlaceId(spot.id);
                    mapControllerRef.current?.flyTo(spot.coords);
                  }}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3.5 transition-colors ${
                    isSelected
                      ? 'border-[#08C9E8] bg-[#08C9E8]/10'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[#08C9E8]/50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[var(--text-primary)]">{spot.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {spot.district} · <strong>{formatDistance(spot.dist)}</strong>
                    </p>
                  </div>
                  <a
                    href={buildGoogleMapsDirectionsUrl(spot.coords)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`${t.map.directions} ${spot.name}`}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-[#075BEE] shadow-sm transition-colors hover:bg-[#08C9E8]/15 dark:text-[#08C9E8]"
                  >
                    <Navigation className="h-4 w-4" />
                  </a>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Right 8-col Full-Height Real MapLibre GL Stage (Map-First on Mobile!) */}
      <div
        className={
          fullMap
            ? 'fixed inset-4 z-50 flex flex-col rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl'
            : 'order-1 relative min-h-[440px] lg:order-2 lg:col-span-8 lg:min-h-[680px]'
        }
      >
        <div className="relative h-full min-h-[460px] w-full overflow-hidden rounded-3xl border border-[var(--border-subtle)] lg:min-h-[680px]">
          {/* Floating Couple Header Pill + Zoom/FullMap Controls */}
          <div className="pointer-events-none absolute top-4 right-4 left-4 z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="bnus-glass pointer-events-auto inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] px-4 py-2 shadow-sm">
              <span className="text-xs font-extrabold text-[var(--text-primary)]">
                {myDisplayName} &amp; {partnerDisplayName} · {daysTogether.toLocaleString()}d
              </span>
              <Badge tone={partnerIsStale ? 'amber' : 'cyan'}>
                {partnerIsStale ? t.together.locationStale : t.together.locationLive}
              </Badge>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => mapControllerRef.current?.zoomIn()}
                className="bnus-glass flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-primary)] shadow-sm hover:border-[#08C9E8]"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => mapControllerRef.current?.zoomOut()}
                className="bnus-glass flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] text-[var(--text-primary)] shadow-sm hover:border-[#08C9E8]"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Toggle full map"
                onClick={() => setFullMap((v) => !v)}
                className="bnus-glass inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 text-xs font-bold text-[var(--text-primary)] shadow-sm hover:border-[#08C9E8]"
              >
                {fullMap ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                <span className="hidden sm:inline">{fullMap ? 'Thu nhỏ' : 'Full Map'}</span>
              </button>
            </div>
          </div>

          <BnusMapCanvas
            theme={resolvedTheme}
            center={referenceCoords}
            myCoords={myCoords}
            myPrecision={myPrecision}
            myAvatarUrl={myAvatarUrl}
            myInitials={myInitials}
            partnerCoords={partnerCoords}
            partnerIsStale={partnerIsStale}
            partnerAvatarUrl={partnerAvatarUrl}
            partnerInitials={partnerInitials}
            showDistanceLine={showDistanceLine}
            places={sortedPlaces}
            selectedPlaceId={selectedPlace?.id ?? null}
            pickMode={showPinForm}
            onSelectPlace={(id) => {
              setPartnerFocused(false);
              setSelectedPlaceId((prev) => (prev === id ? null : id));
            }}
            onSelectPartner={() => {
              setSelectedPlaceId(null);
              setPartnerFocused(true);
            }}
            onDismissPlace={() => {
              setSelectedPlaceId(null);
              setPartnerFocused(false);
            }}
            onPickCoords={(coords) => {
              setPinCoords(coords);
              setLinkStatus(`Map pin: ${coords.lat}, ${coords.lng}`);
            }}
            mapRefOut={mapControllerRef}
          />

          {/* Zenly / Bump Quick-Focus Avatar Dock (Bottom-Left) */}
          <div className="pointer-events-auto absolute bottom-4 left-4 z-10 flex items-center gap-2">
            <button
              type="button"
              onClick={focusPartnerOnMap}
              title={locale === 'vi' ? `Bay tới vị trí ${partnerDisplayName}` : `Fly to ${partnerDisplayName}`}
              className={`bnus-glass group flex cursor-pointer items-center gap-2 rounded-full border p-1 pr-3 shadow-lg transition-all hover:scale-105 ${
                partnerFocused
                  ? 'border-[#FF7FA3] ring-2 ring-[#FF7FA3]/35'
                  : 'border-[var(--border-subtle)] hover:border-[#FF7FA3]'
              }`}
            >
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#FF7FA3] bg-gradient-to-br from-[#FF7FA3] to-[#F43F5E] text-[11px] font-extrabold text-white">
                {partnerAvatarUrl ? (
                  <img src={partnerAvatarUrl} alt={partnerDisplayName} className="h-full w-full object-cover" />
                ) : (
                  partnerInitials
                )}
                <span
                  className={`absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white ${
                    partnerIsStale ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />
              </span>
              <span className="text-left">
                <span className="block max-w-[110px] truncate text-xs font-extrabold text-[var(--text-primary)]">
                  {partnerDisplayName}
                </span>
                <span className="block text-[10px] font-semibold text-[#FF7FA3]">
                  {locale === 'vi' ? 'Bấm để bay tới' : 'Tap to locate'}
                </span>
              </span>
            </button>

            {myCoords && myPrecision !== 'off' && (
              <button
                type="button"
                onClick={focusMeOnMap}
                title={locale === 'vi' ? 'Về vị trí của tôi' : 'Center on me'}
                className="bnus-glass flex h-11 w-11 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-[#08C9E8] bg-gradient-to-br from-[#08C9E8] to-[#075BEE] text-[11px] font-extrabold text-white shadow-lg transition-transform hover:scale-105"
              >
                {myAvatarUrl ? (
                  <img src={myAvatarUrl} alt={myDisplayName} className="h-full w-full object-cover" />
                ) : (
                  myInitials
                )}
              </button>
            )}
          </div>

          {/* Floating Partner Zenly/Bump Focus Card */}
          {partnerFocused && !selectedPlace && (
            <div className="bnus-glass absolute right-4 bottom-4 z-10 w-[calc(100%-2rem)] max-w-xs rounded-2xl border border-[#FF7FA3]/40 p-4 shadow-lg">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#FF7FA3] bg-gradient-to-br from-[#FF7FA3] to-[#F43F5E] text-xs font-extrabold text-white">
                    {partnerAvatarUrl ? (
                      <img src={partnerAvatarUrl} alt={partnerDisplayName} className="h-full w-full object-cover" />
                    ) : (
                      partnerInitials
                    )}
                  </span>
                  <div>
                    <h4 className="text-sm font-extrabold text-[var(--text-primary)]">{partnerDisplayName}</h4>
                    <p className="text-xs text-[var(--text-muted)]">
                      {partnerIsStale
                        ? locale === 'vi'
                          ? 'Vị trí gần nhất (>30p)'
                          : 'Last known (>30m)'
                        : locale === 'vi'
                          ? 'Đang chia sẻ trực tiếp'
                          : 'Sharing live'}
                      {myCoords && myPrecision !== 'off'
                        ? ` · ${formatDistance(haversineMeters(myCoords, partnerCoords))}`
                        : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close partner focus"
                  onClick={() => setPartnerFocused(false)}
                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <a
                  href={buildGoogleMapsDirectionsUrl(partnerCoords)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1"
                >
                  <Button variant="primary" size="sm" className="w-full">
                    <Navigation className="h-3.5 w-3.5" />
                    {t.map.directions}
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </a>
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() => sendTactilePulse()}
                  title={locale === 'vi' ? 'Gửi nhịp nhớ' : 'Send Pulse'}
                >
                  <Heart className="h-3.5 w-3.5 text-[#FF7FA3]" />
                </Button>
              </div>
            </div>
          )}

          {/* Floating Selected Place Card (ONLY appears when user clicks a pin or place) */}
          {selectedPlace && (
            <div className="bnus-glass absolute right-4 bottom-4 left-4 z-10 max-w-sm rounded-2xl border border-[var(--border-subtle)] p-4 shadow-lg sm:left-auto">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-extrabold text-[var(--text-primary)]">{selectedPlace.name}</h4>
                  <p className="text-xs text-[var(--text-muted)]">
                    {selectedPlace.district} · <strong>{formatDistance(selectedPlace.dist)}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge tone={selectedPlace.status === 'tried' ? 'emerald' : 'amber'}>
                    {selectedPlace.status === 'tried' ? t.map.statusTried : t.map.statusWant}
                  </Badge>
                  <button
                    type="button"
                    aria-label="Close place preview"
                    onClick={() => setSelectedPlaceId(null)}
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {selectedPlace.note && (
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{selectedPlace.note}</p>
              )}
              <div className="mt-3 flex items-center gap-2">
                <a
                  href={buildGoogleMapsDirectionsUrl(selectedPlace.coords)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1"
                >
                  <Button variant="primary" size="sm" className="w-full">
                    <MapPin className="h-3.5 w-3.5" />
                    {t.map.directions}
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </a>
                <Button variant="soft" size="sm" onClick={() => togglePlaceStatus(selectedPlace.id)}>
                  <Check className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => deletePlace(selectedPlace.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Just-in-Time Voluntary Location Consent Modal (specs.md 5.1 & 8) */}
      {pendingConsentMode && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <Card elevated className="w-full max-w-md space-y-4 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#075BEE] dark:text-[#08C9E8]">
                <ShieldCheck className="h-5 w-5" />
                <h3 className="text-base font-extrabold">
                  {locale === 'vi' ? 'Xác nhận chia sẻ vị trí tự nguyện' : 'Voluntary Location Sharing Consent'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingConsentMode(null)}
                className="cursor-pointer rounded-xl p-1 text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              <li>
                •{' '}
                {locale === 'vi'
                  ? 'Chỉ duy nhất Minh Thư (Krystal) trong Couple Space thấy vị trí của bạn.'
                  : 'Only Minh Thu (Krystal) inside your Couple Space can view your location.'}
              </li>
              <li>
                •{' '}
                {locale === 'vi'
                  ? 'BNUS không lưu lịch sử di chuyển (chỉ giữ 1 vị trí gần nhất) và xóa tọa độ ngay khi bạn tắt.'
                  : 'BNUS stores no location history (last known location only) and wipes coordinates immediately when turned off.'}
              </li>
              <li>
                •{' '}
                {locale === 'vi'
                  ? 'Bạn có toàn quyền tắt chia sẻ bất kỳ lúc nào mà không cần sự đồng ý của đối phương.'
                  : 'You can turn off sharing anytime unilaterally without partner approval.'}
              </li>
            </ul>
            <div className="flex gap-2 pt-2">
              <Button variant="soft" className="flex-1" onClick={() => setPendingConsentMode(null)}>
                {t.common.cancel}
              </Button>
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => {
                  setMySharingMode(pendingConsentMode, true);
                  setPendingConsentMode(null);
                }}
              >
                {locale === 'vi' ? 'Tôi đồng ý bật' : 'I Agree & Enable'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
    </CoupleSpaceGate>
  );
}
