'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { IWuTableColumnDef } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { ConfirmModal } from '@field-ranger/components/shared/ConfirmModal';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { PageContainer } from '@field-ranger/components/shared/PageContainer';
import { SkeletonBar } from '@field-ranger/components/shared/SkeletonBar';
import {
  addLocation,
  archiveLocation,
  delay,
  updateLocation,
} from '@field-ranger/data/mock-store';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import type { Location } from '@field-ranger/types/models';

import styles from './LocationsScreen.module.css';

const LocationMap = dynamic(() => import('./LocationMap').then((m) => ({ default: m.LocationMap })), {
  ssr: false,
});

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
const WuTable = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTable })),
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

const PLACE_SUGGESTIONS = [
  { name: 'Shaniwar Wada, Pune', lat: 18.5196, lng: 73.8553 },
  { name: 'Pune Railway Station', lat: 18.5285, lng: 73.8742 },
  { name: 'FC Road, Pune', lat: 18.5204, lng: 73.8408 },
  { name: 'Aga Khan Palace, Pune', lat: 18.5526, lng: 73.8969 },
  { name: 'Sinhagad Fort trailhead', lat: 18.3665, lng: 73.7557 },
];

type ModalMode = { type: 'add' } | { type: 'edit'; locationId: string };

function parseCoordinates(raw: string): { lat: number; lng: number } | null {
  const parts = raw.split(',').map((p) => p.trim());
  if (parts.length !== 2) return null;
  const lat = Number(parts[0]);
  const lng = Number(parts[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

function googleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

export function LocationsScreen() {
  const { showToast } = useWuShowToast();
  const { locations } = useMockStore();

  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<ModalMode | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Location | null>(null);
  const [name, setName] = useState('');
  const [coordsText, setCoordsText] = useState('18.5204, 73.8567');
  const [radiusKm, setRadiusKm] = useState('0.5');
  const [note, setNote] = useState('');
  const [placeSearch, setPlaceSearch] = useState('');
  const [searchState, setSearchState] = useState<'idle' | 'searching' | 'empty' | 'unavailable'>(
    'idle',
  );

  const activeLocations = useMemo(
    () => locations.filter((loc) => !loc.isArchived),
    [locations],
  );

  const position = useMemo(() => parseCoordinates(coordsText) ?? { lat: 18.5204, lng: 73.8567 }, [
    coordsText,
  ]);

  useEffect(() => {
    let active = true;
    void delay(400).then(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const openAdd = () => {
    setName('');
    setCoordsText('18.5204, 73.8567');
    setRadiusKm('0.5');
    setNote('');
    setPlaceSearch('');
    setSearchState('idle');
    setModal({ type: 'add' });
  };

  const openEdit = (location: Location) => {
    setName(location.name);
    setCoordsText(`${location.latitude}, ${location.longitude}`);
    setRadiusKm(String(location.radiusKm));
    setNote(location.note ?? '');
    setPlaceSearch('');
    setSearchState('idle');
    setModal({ type: 'edit', locationId: location.id });
  };

  const runPlaceSearch = useCallback(async () => {
    const query = placeSearch.trim();
    if (!query) return;
    setSearchState('searching');
    await delay(350);
    if (query.toLowerCase().includes('unavailable')) {
      setSearchState('unavailable');
      return;
    }
    const hits = PLACE_SUGGESTIONS.filter((p) =>
      p.name.toLowerCase().includes(query.toLowerCase()),
    );
    if (hits.length === 0) {
      setSearchState('empty');
      return;
    }
    const first = hits[0];
    setCoordsText(`${first.lat}, ${first.lng}`);
  }, [placeSearch]);

  const searchResults = useMemo(() => {
    const query = placeSearch.trim().toLowerCase();
    if (!query || searchState === 'searching') return [];
    return PLACE_SUGGESTIONS.filter((p) => p.name.toLowerCase().includes(query));
  }, [placeSearch, searchState]);

  const saveLocation = () => {
    const parsed = parseCoordinates(coordsText);
    if (!name.trim() || !parsed) {
      showToast({ message: 'Enter a name and valid coordinates.', variant: 'error' });
      return;
    }
    const radius = Number(radiusKm);
    if (!Number.isFinite(radius) || radius <= 0) {
      showToast({ message: 'Radius must be greater than 0.', variant: 'error' });
      return;
    }
    const input = {
      name,
      latitude: parsed.lat,
      longitude: parsed.lng,
      radiusKm: radius,
      note,
      address: note.trim() || null,
    };
    if (modal?.type === 'edit') {
      updateLocation(modal.locationId, input);
      showToast({ message: 'Location updated', variant: 'success' });
    } else {
      addLocation(input);
      showToast({ message: 'Location added', variant: 'success' });
    }
    setModal(null);
  };

  const columns = useMemo(
    () =>
      [
        { accessorKey: 'name', header: 'Name' },
        {
          id: 'coordinates',
          header: 'Coordinates',
          cell: ({ row }) => {
            const { latitude, longitude } = row.original;
            const label = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
            return (
              <a
                className={styles.coordsLink}
                href={googleMapsUrl(latitude, longitude)}
                target="_blank"
                rel="noreferrer"
              >
                Open in Google Maps ({label})
              </a>
            );
          },
        },
        {
          id: 'radius',
          header: 'Radius',
          cell: ({ row }) => `${row.original.radiusKm} km`,
        },
        {
          id: 'note',
          header: 'Note',
          cell: ({ row }) => row.original.note ?? '—',
        },
        {
          id: 'actions',
          header: '',
          cell: ({ row }) => (
            <div className={styles.rowActions}>
              <button
                type="button"
                className={styles.editLink}
                onClick={() => openEdit(row.original)}
              >
                Edit
              </button>
              <button
                type="button"
                className={styles.archiveBtn}
                onClick={() => setArchiveTarget(row.original)}
              >
                Archive
              </button>
            </div>
          ),
        },
      ] as IWuTableColumnDef<Location>[],
    [],
  );

  if (loading) {
    return (
      <PageContainer>
        <SkeletonBar height={28} width="140px" />
        <SkeletonBar height={320} />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className={styles.pageHeader}>
        <div className={styles.pageHeaderText}>
          <h1 className={styles.pageTitle}>Locations</h1>
          <p className={styles.pageSubtitle}>
            Organisation places used for field interviews and check-in.
          </p>
        </div>
        <WuButton
          variant="primary"
          Icon={<span className="wm-add" aria-hidden />}
          onClick={openAdd}
        >
          Add location
        </WuButton>
      </div>

      <div className={styles.tableWrap}>
        <WuTable
          data={activeLocations as unknown[]}
          columns={columns as unknown as IWuTableColumnDef<unknown>[]}
          variant="unstyled"
          size="default"
          tableLayout="fixed"
          sort={{ enabled: true }}
          NoDataContent={
            <EmptyState title="No locations yet. Add the places your agents interview at." />
          }
        />
      </div>

      {modal ? (
        <WuModal open onOpenChange={(open) => !open && setModal(null)} variant="action" size="md">
          <WuModalHeader>{modal.type === 'add' ? 'Add location' : 'Edit location'}</WuModalHeader>
          <WuModalContent>
            <div className={styles.modalField}>
              <WuInput
                variant="outlined"
                placeholder="e.g. Pune Camp market"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className={styles.modalField}>
              <WuInput
                variant="outlined"
                placeholder="Search a place, e.g. Shaniwar Wada, Pune"
                value={placeSearch}
                onChange={(e) => {
                  setPlaceSearch(e.target.value);
                  setSearchState('idle');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void runPlaceSearch();
                }}
              />
              {searchState === 'searching' ? (
                <p className={styles.searchMeta}>Searching…</p>
              ) : null}
              {searchState === 'empty' ? (
                <p className={styles.searchMeta}>
                  No places found. Try another name, or click the map.
                </p>
              ) : null}
              {searchState === 'unavailable' ? (
                <p className={styles.searchMeta}>
                  Search is not available right now. Click the map instead.
                </p>
              ) : null}
              {searchResults.length > 0 && searchState === 'idle' ? (
                <ul className={styles.searchResults}>
                  {searchResults.map((place) => (
                    <li key={place.name}>
                      <button
                        type="button"
                        className={styles.searchResultItem}
                        onClick={() => {
                          setCoordsText(`${place.lat}, ${place.lng}`);
                          if (!name.trim()) setName(place.name);
                        }}
                      >
                        {place.name}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              <LocationMap
                latitude={position.lat}
                longitude={position.lng}
                radiusKm={Number(radiusKm) || 0.5}
                onPositionChange={(lat, lng) => setCoordsText(`${lat.toFixed(6)}, ${lng.toFixed(6)}`)}
              />
            </div>

            <div className={styles.modalField}>
              <WuInput
                variant="outlined"
                placeholder="18.5204, 73.8567"
                value={coordsText}
                onChange={(e) => setCoordsText(e.target.value)}
              />
              <p className={styles.modalHelper}>
                In Google Maps: right-click the place, then click the numbers to copy them.
              </p>
            </div>

            <div className={styles.modalField}>
              <WuInput
                variant="outlined"
                placeholder="Radius (km)"
                value={radiusKm}
                onChange={(e) => setRadiusKm(e.target.value)}
              />
              <p className={styles.modalHelper}>
                — interviews within this distance count as here
              </p>
            </div>

            <div className={styles.modalField}>
              <WuTextarea
                placeholder="Street address or landmark"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8 }}>
            <WuModalClose variant="outline">Cancel</WuModalClose>
            <WuButton variant="primary" onClick={saveLocation}>
              Save
            </WuButton>
          </WuModalFooter>
        </WuModal>
      ) : null}

      <ConfirmModal
        open={archiveTarget !== null}
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(null);
        }}
        title="Archive location"
        description={
          archiveTarget
            ? `${archiveTarget.name} will be removed from active project location lists.`
            : ''
        }
        confirmLabel="Archive"
        destructive
        onConfirm={() => {
          if (!archiveTarget) return;
          archiveLocation(archiveTarget.id);
          showToast({ message: 'Location archived', variant: 'success' });
        }}
      />
    </PageContainer>
  );
}