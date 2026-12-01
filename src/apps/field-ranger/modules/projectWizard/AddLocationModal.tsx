'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { LocationMap } from '@field-ranger/modules/locations/LocationMap';
import { addLocation } from '@field-ranger/data/mock-store';
import { areaKm2, formatRadiusLabel } from './wizardHelpers';

import styles from './CreateProjectScreen.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuInput = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuInput })),
  { ssr: false },
);
const WuTextarea = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTextarea })),
  { ssr: false },
);
const WuFormGroup = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuFormGroup })),
  { ssr: false },
);
const WuLabel = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuLabel })),
  { ssr: false },
);
const WuModal = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModal })),
  { ssr: false },
);
const WuModalHeader = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalHeader })),
  { ssr: false },
);
const WuModalContent = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalContent })),
  { ssr: false },
);
const WuModalFooter = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalFooter })),
  { ssr: false },
);
const WuModalClose = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalClose })),
  { ssr: false },
);
const WuSlider = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSlider })),
  { ssr: false },
);

const PLACE_SUGGESTIONS = [
  {
    name: 'Shaniwar Wada, Pune',
    lat: 18.5195,
    lng: 73.8553,
    address: 'Shaniwar Wada, Shaniwar Peth, Pune, Maharashtra 411030, India',
  },
  {
    name: 'Pune Camp market',
    lat: 18.518956,
    lng: 73.876819,
    address: '1-B Camp, Pune, Maharashtra 411001, India, Pune Cantonment',
  },
  {
    name: 'Camp, Pune',
    lat: 18.518956,
    lng: 73.876819,
    address: '1-B Camp, Pune, Maharashtra 411001, India, Pune Cantonment',
  },
  {
    name: 'Koregaon Park, Pune',
    lat: 18.5362,
    lng: 73.8937,
    address: 'Koregaon Park, Pune, Maharashtra 411001, India',
  },
];

const RADIUS_PRESETS_M = [500, 1000, 2000, 5000, 10000];

function parseCoordinates(raw: string): { lat: number; lng: number } | null {
  const match = raw.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

interface AddLocationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (locationId: string) => void;
}

export function AddLocationModal({ open, onOpenChange, onSaved }: AddLocationModalProps) {
  const { showToast } = useWuShowToast();
  const [name, setName] = useState('');
  const [placeSearch, setPlaceSearch] = useState('');
  const [lat, setLat] = useState(18.5204);
  const [lng, setLng] = useState(73.8567);
  const [pinned, setPinned] = useState(false);
  const [radiusMeters, setRadiusMeters] = useState(2000);
  const [unit, setUnit] = useState<'km' | 'm'>('km');
  const [note, setNote] = useState('');
  const [pasteMode, setPasteMode] = useState(false);
  const [coordsText, setCoordsText] = useState('');

  const radiusKm = radiusMeters / 1000;
  const displayValue = unit === 'km' ? Number((radiusMeters / 1000).toFixed(2)) : radiusMeters;

  const footerLabel = useMemo(() => {
    const label = name.trim() || 'Untitled location';
    return `${label} · ${formatRadiusLabel(radiusKm)} radius`;
  }, [name, radiusKm]);

  const applyPlace = (query: string) => {
    const hit = PLACE_SUGGESTIONS.find((p) => p.name.toLowerCase().includes(query.toLowerCase()));
    if (!hit) return;
    setLat(hit.lat);
    setLng(hit.lng);
    setPinned(true);
    setNote(hit.address);
    if (!name.trim()) setName(hit.name.includes('Camp') ? 'QA Test - Pune Camp' : hit.name);
  };

  const reset = () => {
    setName('');
    setPlaceSearch('');
    setLat(18.5204);
    setLng(73.8567);
    setPinned(false);
    setRadiusMeters(2000);
    setUnit('km');
    setNote('');
    setPasteMode(false);
    setCoordsText('');
  };

  const save = () => {
    if (!name.trim()) {
      showToast({ message: 'Enter a location name.', variant: 'error' });
      return;
    }
    if (!pinned) {
      showToast({ message: 'Drop a pin on the map or search a place.', variant: 'error' });
      return;
    }
    const location = addLocation({
      name: name.trim(),
      latitude: lat,
      longitude: lng,
      radiusKm,
      note,
      address: note.trim() || null,
    });
    showToast({ message: `Saved "${location.name}"`, variant: 'success' });
    onSaved(location.id);
    reset();
    onOpenChange(false);
  };

  const bumpRadius = (delta: number) => {
    const step = unit === 'km' ? 1000 : 100;
    setRadiusMeters((m) => Math.min(20000, Math.max(100, m + delta * step)));
  };

  return (
    <WuModal open={open} onOpenChange={onOpenChange} variant="action" size="lg">
      <WuModalHeader>Add location</WuModalHeader>
      <WuModalContent>
        <div className={styles.modalGrid}>
          <div className={styles.fieldStack}>
            <WuFormGroup
              Label={<WuLabel>Name</WuLabel>}
              Input={
                <WuInput
                  variant="outlined"
                  placeholder="e.g. Pune Camp market"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              }
            />
            <WuFormGroup
              Label={<WuLabel>Place</WuLabel>}
              Input={
                pasteMode ? (
                  <WuInput
                    variant="outlined"
                    placeholder="18.5204, 73.8567"
                    value={coordsText}
                    onChange={(e) => {
                      setCoordsText(e.target.value);
                      const parsed = parseCoordinates(e.target.value);
                      if (parsed) {
                        setLat(parsed.lat);
                        setLng(parsed.lng);
                        setPinned(true);
                      }
                    }}
                  />
                ) : (
                  <WuInput
                    variant="outlined"
                    placeholder="Search a place, e.g. Shaniwar Wada, Pune"
                    value={placeSearch}
                    onChange={(e) => {
                      setPlaceSearch(e.target.value);
                      if (e.target.value.trim().length >= 3) applyPlace(e.target.value.trim());
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        applyPlace(placeSearch.trim());
                      }
                    }}
                  />
                )
              }
            />
            <p className={styles.sectionHint} style={{ marginTop: -8 }}>
              Search for a place, or click the map to drop a pin.
            </p>
            <div className={styles.pinMeta}>
              <span>
                {pinned ? `Pinned at ${lat.toFixed(6)}, ${lng.toFixed(6)}` : 'No pin yet'}
              </span>
              <WuButton
                variant="link"
                onClick={() => {
                  setPasteMode((v) => !v);
                  setCoordsText(pinned ? `${lat}, ${lng}` : '');
                }}
              >
                Paste coordinates
              </WuButton>
            </div>

            <div>
              <div className={styles.radiusHeader}>
                <WuLabel>Radius</WuLabel>
                <span className={styles.sectionHint} style={{ margin: 0 }}>
                  ≈ {areaKm2(radiusKm)} km² covered
                </span>
              </div>
              <div className={styles.radiusControls}>
                <div className={styles.stepperBox}>
                  <button type="button" className={styles.stepperBtn} onClick={() => bumpRadius(-1)}>
                    −
                  </button>
                  <span className={styles.stepperValue}>{displayValue}</span>
                  <button type="button" className={styles.stepperBtn} onClick={() => bumpRadius(1)}>
                    +
                  </button>
                </div>
                <div className={styles.unitToggle}>
                  <button
                    type="button"
                    className={`${styles.unitBtn} ${unit === 'km' ? styles.unitBtnActive : ''}`}
                    onClick={() => setUnit('km')}
                  >
                    km
                  </button>
                  <button
                    type="button"
                    className={`${styles.unitBtn} ${unit === 'm' ? styles.unitBtnActive : ''}`}
                    onClick={() => setUnit('m')}
                  >
                    m
                  </button>
                </div>
              </div>
              <WuSlider
                min={100}
                max={10000}
                step={100}
                value={radiusMeters}
                onValueChange={(value) => {
                  if (typeof value === 'number') setRadiusMeters(value);
                }}
              />
              <div className={styles.presetRow}>
                {RADIUS_PRESETS_M.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`${styles.presetChip} ${
                      radiusMeters === preset ? styles.presetChipActive : ''
                    }`}
                    onClick={() => setRadiusMeters(preset)}
                  >
                    {preset >= 1000 ? `${preset / 1000} km` : `${preset} m`}
                  </button>
                ))}
              </div>
              <p className={styles.sectionHint} style={{ marginTop: 8 }}>
                Interviews within this distance of the pin count as this location.
              </p>
            </div>

            <WuFormGroup
              Label={<WuLabel>Note (optional)</WuLabel>}
              Input={
                <WuTextarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Address or landmark notes"
                />
              }
            />
          </div>

          <LocationMap
            latitude={lat}
            longitude={lng}
            radiusKm={radiusKm}
            height={420}
            showHint
            onPositionChange={(nextLat, nextLng) => {
              setLat(nextLat);
              setLng(nextLng);
              setPinned(true);
            }}
          />
        </div>
      </WuModalContent>
      <WuModalFooter style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <span className={styles.modalFooterMeta}>{footerLabel}</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <WuModalClose
            variant="outlined"
            onClick={() => {
              reset();
            }}
          >
            Cancel
          </WuModalClose>
          <WuButton variant="primary" onClick={save}>
            Save location
          </WuButton>
        </div>
      </WuModalFooter>
    </WuModal>
  );
}
