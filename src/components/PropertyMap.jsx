import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { formatPrice } from '../utils/formatters';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

const createCustomIcon = (price, isSelected) => {
  return L.divIcon({
    className: 'custom-div-icon',
    html: `
      <div style="
        padding: 4px 10px;
        border-radius: 9999px;
        font-weight: 700;
        font-size: 12px;
        white-space: nowrap;
        box-shadow: 0 6px 18px rgba(0,0,0,0.45);
        border: 1.5px solid ${isSelected ? '#34D399' : 'rgba(255,255,255,0.28)'};
        background: ${isSelected ? '#34D399' : '#121715'};
        color: ${isSelected ? '#0B0E0D' : '#F4F5F3'};
        transform: ${isSelected ? 'scale(1.12)' : 'scale(1)'};
        transition: transform 0.15s ease;
      ">
        ${formatPrice(price)}
      </div>
    `,
    iconSize: [72, 26],
    iconAnchor: [36, 26],
    popupAnchor: [0, -24],
  });
};

function MapUpdater({ properties, center, zoom }) {
  const map = useMap();
  useEffect(() => {
    const positions = properties
      .filter((property) => Number.isFinite(property.latitude) && Number.isFinite(property.longitude))
      .map((property) => [property.latitude, property.longitude]);

    if (positions.length > 1) {
      map.fitBounds(positions, { padding: [36, 36], maxZoom: 14 });
    } else if (positions.length === 1) {
      map.setView(positions[0], Math.max(zoom, 14));
    } else {
      map.setView(center, zoom);
    }
  }, [properties, center, zoom, map]);
  return null;
}

function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click(event) {
      onMapClick?.(event.latlng);
    },
  });
  return null;
}

export default function PropertyMap({
  properties = [],
  center = [19.0760, 72.8777],
  zoom = 12,
  selectedId = null,
  selectedPosition = null,
  framed = true,
  onMapClick,
  onMarkerClick,
}) {
  return (
    <div
      className={`dark-map-tiles relative z-0 h-full min-h-[360px] w-full overflow-hidden bg-[#0F1412] ${
        framed ? 'rounded-2xl border border-white/12' : ''
      }`}
    >
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        attributionControl={false}
        className="absolute inset-0 h-full w-full"
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapUpdater properties={properties} center={center} zoom={zoom} />
        <MapClickHandler onMapClick={onMapClick} />
        {selectedPosition && (
          <Marker position={selectedPosition}>
            <Popup>Selected property location</Popup>
          </Marker>
        )}

        {properties.map((property) => {
          if (!property.latitude || !property.longitude) return null;
          const isSelected = selectedId === property.id;

          return (
            <Marker
              key={property.id}
              position={[property.latitude, property.longitude]}
              icon={createCustomIcon(property.price, isSelected)}
              eventHandlers={{
                click: () => {
                  if (onMarkerClick) onMarkerClick(property.id);
                },
              }}
            >
              <Popup>
                <div className="p-1 text-zinc-900">
                  <h3 className="mb-1 w-48 truncate font-semibold">{property.title}</h3>
                  <p className="mb-1 font-bold text-emerald-800">{formatPrice(property.price, property.listingType)}</p>
                  <p className="text-xs text-zinc-600">{property.address || `${property.locality}, ${property.city}`}</p>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
