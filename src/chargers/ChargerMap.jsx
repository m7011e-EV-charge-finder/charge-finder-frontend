import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function buildPopupContent(station) {
  const wrapper = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = station.name;
  wrapper.appendChild(title);

  const details = document.createElement('div');
  const parts = [station.street, station.city].filter(Boolean).join(', ');
  const power = station.maxPowerKw > 0 ? ` · ${station.maxPowerKw} kW` : '';
  details.textContent = `${parts}${power}`;
  wrapper.appendChild(details);

  return wrapper;
}

export function ChargerMap({ chargers, selectedStation }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current).setView([65.5848, 22.1567], 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const bounds = [];

    for (const station of chargers) {
      const coords = station.location?.coordinates;
      if (!Array.isArray(coords) || coords.length !== 2) continue;
      const [lng, lat] = coords;
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      const marker = L.marker([lat, lng]).addTo(layer);
      marker.bindPopup(buildPopupContent(station));
      bounds.push([lat, lng]);

      if (selectedStation?.id === station.id) {
        marker.openPopup();
      }
    }

    const selCoords = selectedStation?.location?.coordinates;
    if (Array.isArray(selCoords) && selCoords.length === 2) {
      map.setView([selCoords[1], selCoords[0]], 15);
    } else if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
    }
  }, [chargers, selectedStation]);

  return <div ref={containerRef} className="charger-map" aria-label="Charging stations map" />;
}
