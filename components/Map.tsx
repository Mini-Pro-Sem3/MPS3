'use client';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import type { Complaint } from '@/lib/client';
const color: Record<string, string> = { Submitted: '#C77B58', Assigned: '#7F9788', 'In Progress': '#D9A74F', Resolved: '#687347' };
export default function Map({ items }: { items: Complaint[] }) {
  const pins = items.filter(c => c.lat != null && c.lng != null);
  const center: [number, number] = pins[0] ? [pins[0].lat!, pins[0].lng!] : [12.9716, 77.5946];
  return (
    <MapContainer key={center.join()} center={center} zoom={13} className="h-80 rounded-2xl">
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors" />
      {pins.map(c => (
        <CircleMarker key={c.id} center={[c.lat!, c.lng!]} radius={9} pathOptions={{ color: color[c.status], fillOpacity: 0.8 }}>
          <Popup>{c.id}: {c.location} ({c.status}){c.reporter_name ? ` — by ${c.reporter_name}` : ''}</Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
