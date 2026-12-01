'use client';

import L from 'leaflet';
import { useEffect } from 'react';
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';

import 'leaflet/dist/leaflet.css';

interface LocationMapProps {
  latitude: number;
  longitude: number;
  radiusKm: number;
  onPositionChange: (lat: number, lng: number) => void;
  height?: number;
  showHint?: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function MapClickHandler({
  onPositionChange,
}: {
  onPositionChange: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onPositionChange(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function CenterFollower({ latitude, longitude }: { latitude: number; longitude: number }) {
  const map = useMap();
  useEffect(() => {
    map.panTo([latitude, longitude]);
  }, [latitude, longitude, map]);
  return null;
}

export function LocationMap({
  latitude,
  longitude,
  radiusKm,
  onPositionChange,
  height = 220,
  showHint = false,
}: LocationMapProps) {
  return (
    <div
      style={{
        position: 'relative',
        height,
        borderRadius: 8,
        overflow: 'hidden',
        border: '1px solid var(--fr-gray-200)',
      }}
    >
      <MapContainer
        center={[latitude, longitude]}
        zoom={14}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onPositionChange={onPositionChange} />
        <CenterFollower latitude={latitude} longitude={longitude} />
        <Marker
          position={[latitude, longitude]}
          draggable
          eventHandlers={{
            dragend: (e) => {
              const pos = e.target.getLatLng();
              onPositionChange(pos.lat, pos.lng);
            },
          }}
        />
        <Circle
          center={[latitude, longitude]}
          radius={radiusKm * 1000}
          pathOptions={{ color: '#2563eb', fillColor: '#2563eb', fillOpacity: 0.12 }}
        />
      </MapContainer>
      {showHint ? (
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 500,
            background: '#fff',
            border: '1px solid #e5e7eb',
            borderRadius: 999,
            padding: '6px 12px',
            fontSize: 12,
            color: '#545e6b',
            boxShadow: '0 2px 8px rgb(0 0 0 / 10%)',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
          }}
        >
          Click to drop pin · drag the handle to resize
        </div>
      ) : null}
    </div>
  );
}