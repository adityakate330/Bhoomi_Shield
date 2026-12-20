import { useState } from 'react';
import { MapContainer, TileLayer, Polygon, CircleMarker, Popup } from 'react-leaflet';
import { Layers, Waves, Flame, SlidersHorizontal } from 'lucide-react';
import { getScorePalette } from '@/lib/scoreUtils';

export function ClaimDetailMap({ claim, firmsPoints = [] }) {
  const [showOverlay, setShowOverlay] = useState(true);
  const [afterOpacity, setAfterOpacity] = useState(65); // 0 = before disaster, 100 = post-disaster overlay
  const [satelliteStyle, setSatelliteStyle] = useState(true);

  const center = claim?.parcel?.center || [16.7312, 74.6012];
  const ring = claim?.parcel?.geometry?.coordinates?.[0] || [];
  const latLngs = ring.map(([lng, lat]) => [lat, lng]);
  const pal = getScorePalette(claim?.evidence_completeness_score ?? 0);

  // Build local synthetic impact polygon intersecting the parcel
  const impactPoly = latLngs.map(([lat, lng], idx) => [
    lat + (idx % 2 === 0 ? -0.0005 : 0.0004),
    lng + (idx < 2 ? -0.0006 : 0.0008),
  ]);

  const nearbyFirms = firmsPoints.filter(
    (p) => p.district === claim?.farmer?.district
  );

  return (
    <div className="earth-card flex h-full flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-satellite-900 px-4 py-3 text-slate-100">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Layers className="h-4 w-4 text-wheat-200" aria-hidden="true" />
          <span>Parcel {claim.parcel.survey_number} • {claim.parcel.area_ha} ha</span>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setShowOverlay((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 ${
              showOverlay
                ? claim.disaster_type === 'flood'
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-orange-400 bg-orange-500/20 text-orange-200'
                : 'border-satellite-700 text-slate-400'
            }`}
          >
            {claim.disaster_type === 'flood' ? <Waves className="h-3.5 w-3.5" /> : <Flame className="h-3.5 w-3.5" />}
            {claim.disaster_type === 'flood' ? 'SAR Overlay' : 'FIRMS Overlay'}
          </button>
          <button
            type="button"
            onClick={() => setSatelliteStyle((s) => !s)}
            className="rounded-lg border border-satellite-600 px-2 py-1 text-wheat-200 hover:bg-satellite-800"
          >
            {satelliteStyle ? 'Street View' : 'Dark Radar'}
          </button>
        </div>
      </div>

      <div className="relative min-h-[380px] flex-1">
        <MapContainer center={center} zoom={15} className="h-full w-full min-h-[380px]" scrollWheelZoom={false}>
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url={
              satelliteStyle
                ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
                : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
            }
          />

          {/* Disaster impact overlay controlled by before/after slider */}
          {showOverlay && impactPoly.length >= 3 && (
            <Polygon
              positions={impactPoly}
              pathOptions={{
                color: claim.disaster_type === 'flood' ? '#38bdf8' : '#f97316',
                weight: 1.5,
                dashArray: '4 4',
                fillColor: claim.disaster_type === 'flood' ? '#0ea5e9' : '#ea580c',
                fillOpacity: (afterOpacity / 100) * 0.45,
              }}
            />
          )}

          {/* Primary parcel boundary */}
          {latLngs.length >= 3 && (
            <Polygon
              positions={latLngs}
              pathOptions={{
                color: '#f5e9c8',
                weight: 3,
                fillColor: pal.hex,
                fillOpacity: 0.25,
              }}
            >
              <Popup>
                <div className="text-xs">
                  <p className="font-mono font-bold">{claim.id}</p>
                  <p>Survey: {claim.parcel.survey_number}</p>
                  <p>Area: {claim.parcel.area_ha} ha</p>
                  <p>Est. Overlap: {claim.disaster_overlap_pct}%</p>
                </div>
              </Popup>
            </Polygon>
          )}

          {claim.disaster_type === 'fire' &&
            nearbyFirms.map((pt) => (
              <CircleMarker
                key={pt.id}
                center={[pt.lat, pt.lng]}
                radius={7}
                pathOptions={{ color: '#fff', fillColor: '#f97316', fillOpacity: 0.9, weight: 2 }}
              >
                <Popup>
                  <div className="text-xs">
                    <strong>FIRMS Hotspot ({pt.confidence})</strong>
                    <p>FRP: {pt.frp_mw} MW</p>
                    <p>Acquired: {pt.acq_date}</p>
                  </div>
                </Popup>
              </CircleMarker>
            ))}

          {/* Witness geotags */}
          {claim.attestations
            .filter((a) => a.geotag?.lat && a.geotag?.lng)
            .map((a) => (
              <CircleMarker
                key={a.id}
                center={[a.geotag.lat, a.geotag.lng]}
                radius={5}
                pathOptions={{ color: '#0b1b2b', fillColor: a.role === 'official' ? '#f5e9c8' : '#4ade80', fillOpacity: 1, weight: 1.5 }}
              >
                <Popup>
                  <div className="text-xs">
                    <strong>{a.name}</strong>
                    <p className="capitalize">{a.role} attestation</p>
                    <p>Confidence: {a.confidence}</p>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
        </MapContainer>

        {/* Before / After comparison slider */}
        <div className="glass-dark absolute bottom-3 inset-x-3 z-[400] rounded-xl px-4 py-2.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-wheat-100">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5 text-wheat-300" />
              Before / Post-Disaster Layer Blend
            </span>
            <span className="font-mono">{afterOpacity}% overlay</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={afterOpacity}
            onChange={(e) => setAfterOpacity(Number(e.target.value))}
            aria-label="Before and after disaster layer comparison slider"
            className="mt-1.5 h-1.5 w-full cursor-pointer accent-forest-400"
          />
          <div className="mt-1 flex justify-between text-[10px] text-satellite-200">
            <span>Pre-disaster parcel</span>
            <span>Estimated {claim.disaster_type} overlap ({claim.disaster_overlap_pct}%)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
