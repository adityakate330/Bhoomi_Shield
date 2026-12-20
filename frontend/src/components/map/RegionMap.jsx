import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, CircleMarker, Popup, useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { Layers, Waves, Flame } from 'lucide-react';
import { getScorePalette } from '@/lib/scoreUtils';

function FitToDistrict({ parcels, selectedDistrict }) {
  const map = useMap();
  useEffect(() => {
    const feats = parcels?.features || [];
    const target =
      selectedDistrict && selectedDistrict !== 'all'
        ? feats.filter((f) => f.properties.district === selectedDistrict)
        : feats;
    if (!target.length) return;
    const coords = [];
    target.forEach((f) => {
      const ring = f.geometry?.coordinates?.[0] || [];
      ring.forEach(([lng, lat]) => coords.push([lat, lng]));
    });
    if (coords.length >= 2) {
      map.fitBounds(coords, { padding: [36, 36], maxZoom: selectedDistrict !== 'all' ? 12 : 6 });
    }
  }, [parcels, selectedDistrict, map]);
  return null;
}

export function RegionMap({ parcels, sarFlood, firmsFire = [], selectedDistrict = 'all' }) {
  const [showSar, setShowSar] = useState(true);
  const [showFirms, setShowFirms] = useState(true);
  const [basemap, setBasemap] = useState('standard');

  const tileUrl =
    basemap === 'dark'
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

  const filteredParcels = {
    ...parcels,
    features: (parcels?.features || []).filter(
      (f) => selectedDistrict === 'all' || f.properties.district === selectedDistrict
    ),
  };

  const markerCenter = (geom) => {
    const ring = geom?.coordinates?.[0] || [];
    if (!ring.length) return [22.5, 82.0];
    const lat = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    const lng = ring.reduce((s, p) => s + p[0], 0) / ring.length;
    return [lat, lng];
  };

  return (
    <div className="earth-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-soil-100 bg-satellite-900 px-4 py-3 text-slate-100 dark:border-satellite-800">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Layers className="h-4 w-4 text-wheat-200" aria-hidden="true" />
          <span>Regional Parcel & Disaster Layer Map (Synthetic GeoJSON)</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setShowSar((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 transition-colors ${
              showSar
                ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                : 'border-satellite-600 text-slate-400 hover:text-white'
            }`}
          >
            <Waves className="h-3.5 w-3.5" /> SAR Flood
          </button>
          <button
            type="button"
            onClick={() => setShowFirms((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 transition-colors ${
              showFirms
                ? 'border-orange-400 bg-orange-500/20 text-orange-200'
                : 'border-satellite-600 text-slate-400 hover:text-white'
            }`}
          >
            <Flame className="h-3.5 w-3.5" /> FIRMS Fire
          </button>
          <button
            type="button"
            onClick={() => setBasemap((b) => (b === 'standard' ? 'dark' : 'standard'))}
            className="rounded-lg border border-satellite-600 px-2.5 py-1 text-wheat-200 hover:bg-satellite-800"
          >
            {basemap === 'standard' ? 'Dark Base' : 'Light Base'}
          </button>
        </div>
      </div>

      <div className="relative h-[400px] w-full">
        <MapContainer center={[23.2, 83.5]} zoom={5} className="h-full w-full" scrollWheelZoom={false}>
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url={tileUrl}
          />
          <FitToDistrict parcels={parcels} selectedDistrict={selectedDistrict} />

          {showSar && sarFlood?.features?.length > 0 && (
            <GeoJSON
              key={`sar-${basemap}`}
              data={sarFlood}
              style={{
                color: '#0284c7',
                weight: 1.5,
                dashArray: '4 4',
                fillColor: '#38bdf8',
                fillOpacity: 0.22,
              }}
              onEachFeature={(feature, layer) => {
                const p = feature.properties;
                layer.bindPopup(
                  `<div style="font-size:12px"><strong>${p.label}</strong><br/>District: ${p.district}<br/>Confidence: ${p.confidence}<br/><em>Synthetic Sentinel-1 SAR</em></div>`
                );
              }}
            />
          )}

          {showFirms &&
            firmsFire.map((pt) => (
              <CircleMarker
                key={pt.id}
                center={[pt.lat, pt.lng]}
                radius={6}
                pathOptions={{
                  color: '#9a3412',
                  fillColor: '#f97316',
                  fillOpacity: 0.85,
                  weight: 1.5,
                }}
              >
                <Popup>
                  <div className="text-xs">
                    <strong>NASA FIRMS Hotspot</strong>
                    <p>District: {pt.district}</p>
                    <p>FRP: {pt.frp_mw} MW ({pt.confidence})</p>
                    <p>Date: {pt.acq_date}</p>
                  </div>
                </Popup>
              </CircleMarker>
            ))}

          {/* Always show parcel markers colored by evidence completeness so zoomed-out view is clear */}
          {filteredParcels.features.map((feat) => {
            const p = feat.properties;
            const pal = getScorePalette(p.score);
            return (
              <CircleMarker
                key={p.claim_id}
                center={markerCenter(feat.geometry)}
                radius={7}
                pathOptions={{
                  color: '#0b1b2b',
                  fillColor: pal.hex,
                  fillOpacity: 0.9,
                  weight: 1.5,
                }}
              >
                <Popup>
                  <div className="space-y-1 text-xs">
                    <p className="font-mono font-bold">{p.claim_id}</p>
                    <p className="font-semibold">{p.farmer_name}</p>
                    <p>
                      {p.village}, {p.district} ({p.disaster_type})
                    </p>
                    <p>
                      Score: <strong>{p.score}/100</strong> ({p.confidence_label})
                    </p>
                    <Link
                      to={`/officer/claims/${p.claim_id}`}
                      className="inline-block font-semibold text-forest-800 underline"
                    >
                      Open Claim Review →
                    </Link>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>

        {/* Legend */}
        <div className="glass-dark pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-xl px-3 py-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-green-600" /> High (75–100)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Medium (50–74)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> Low (&lt;50)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-400/70 ring-1 ring-sky-300" /> SAR Flood
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-500" /> FIRMS Fire
          </span>
        </div>
      </div>
    </div>
  );
}
