import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Polygon, CircleMarker, useMap, useMapEvents } from 'react-leaflet';
import { Crosshair, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

function Recenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, 14, { animate: true });
    }
  }, [center, map]);
  return null;
}

function ClickHandler({ onAddPoint }) {
  useMapEvents({
    click(e) {
      onAddPoint([Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5))]);
    },
  });
  return null;
}

function estimateAreaHa(points) {
  if (points.length < 3) return 0;
  // Approximate planar shoelace area around centroid (sufficient for small agricultural parcels)
  const meanLat = points.reduce((s, p) => s + p[0], 0) / points.length;
  const latFactor = 111320;
  const lngFactor = 111320 * Math.cos((meanLat * Math.PI) / 180);
  const xy = points.map(([lat, lng]) => [lng * lngFactor, lat * latFactor]);
  let area = 0;
  for (let i = 0; i < xy.length; i += 1) {
    const [x1, y1] = xy[i];
    const [x2, y2] = xy[(i + 1) % xy.length];
    area += x1 * y2 - x2 * y1;
  }
  return Math.max(0.05, Number((Math.abs(area) / 2 / 10000).toFixed(2)));
}

export function ParcelPickerMap({ center = [16.715, 74.585], value, onChange }) {
  const [points, setPoints] = useState(() => {
    if (value?.coordinates?.[0]?.length >= 4) {
      return value.coordinates[0].slice(0, -1).map(([lng, lat]) => [lat, lng]);
    }
    return [];
  });

  const emitGeometry = (nextPts) => {
    setPoints(nextPts);
    if (nextPts.length >= 3) {
      const ring = [...nextPts.map(([lat, lng]) => [lng, lat]), [nextPts[0][1], nextPts[0][0]]];
      const centroid = [
        Number((nextPts.reduce((s, p) => s + p[0], 0) / nextPts.length).toFixed(5)),
        Number((nextPts.reduce((s, p) => s + p[1], 0) / nextPts.length).toFixed(5)),
      ];
      onChange?.({
        geometry: { type: 'Polygon', coordinates: [ring] },
        center: centroid,
        area_ha: estimateAreaHa(nextPts),
      });
    } else {
      onChange?.({ geometry: null, center, area_ha: 0 });
    }
  };

  const handleAddPoint = (pt) => {
    if (points.length >= 8) return;
    emitGeometry([...points, pt]);
  };

  const handleAutoSample = () => {
    const [lat, lng] = center;
    emitGeometry([
      [Number((lat - 0.0014).toFixed(5)), Number((lng - 0.0019).toFixed(5))],
      [Number((lat - 0.0012).toFixed(5)), Number((lng + 0.002).toFixed(5))],
      [Number((lat + 0.0015).toFixed(5)), Number((lng + 0.0017).toFixed(5))],
      [Number((lat + 0.0013).toFixed(5)), Number((lng - 0.0017).toFixed(5))],
    ]);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <p className="text-slate-600 dark:text-slate-300">
          Click on the map to place at least <strong>3 parcel corners</strong> ({points.length} placed).
        </p>
        <div className="flex items-center gap-2">
          <Button type="button" variant="wheat" size="sm" onClick={handleAutoSample}>
            <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
            Use Demo Parcel Outline
          </Button>
          {points.length > 0 && (
            <Button type="button" variant="ghost" size="sm" onClick={() => emitGeometry([])}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
          )}
        </div>
      </div>

      <div className="relative h-72 w-full overflow-hidden rounded-2xl border border-soil-300 dark:border-satellite-700">
        <MapContainer center={center} zoom={14} className="h-full w-full" scrollWheelZoom={false}>
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Recenter center={center} />
          <ClickHandler onAddPoint={handleAddPoint} />
          {points.map((pt, idx) => (
            <CircleMarker
              key={`${pt[0]}-${pt[1]}-${idx}`}
              center={pt}
              radius={5}
              pathOptions={{ color: '#0b1b2b', fillColor: '#f5e9c8', fillOpacity: 1, weight: 2 }}
            />
          ))}
          {points.length >= 3 && (
            <Polygon
              positions={points}
              pathOptions={{ color: '#14532d', fillColor: '#22c55e', fillOpacity: 0.3, weight: 2.5 }}
            />
          )}
        </MapContainer>
        <div className="pointer-events-none absolute bottom-2 left-2 z-[400] rounded-lg bg-satellite-900/85 px-2.5 py-1 text-[11px] font-medium text-wheat-100 backdrop-blur-sm">
          {points.length >= 3
            ? `Estimated polygon area: ${estimateAreaHa(points)} ha`
            : 'Click map corners or use demo parcel outline'}
        </div>
      </div>
    </div>
  );
}
