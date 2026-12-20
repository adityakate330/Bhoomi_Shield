// Synthetic Sentinel-1 SAR flood polygons and NASA FIRMS fire hotspot points
// aligned to the 5 demo districts in mockClaims.js

export const SAR_FLOOD_GEOJSON = {
  type: 'FeatureCollection',
  metadata: {
    source: 'Sentinel-1 GRD SAR (synthetic demonstration layer)',
    is_synthetic: true,
  },
  features: [
    {
      type: 'Feature',
      properties: {
        id: 'SAR-MH-01',
        district: 'Kolhapur',
        acquired: '2026-07-23T00:45:00Z',
        label: 'Potential flood inundation (Panchganga/Krishna basin)',
        confidence: 'Medium-High',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [74.3, 16.56],
            [74.64, 16.56],
            [74.64, 16.77],
            [74.42, 16.77],
            [74.3, 16.66],
            [74.3, 16.56],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'SAR-AS-01',
        district: 'Dhemaji',
        acquired: '2026-06-29T12:18:00Z',
        label: 'Potential flood inundation (Brahmaputra north bank)',
        confidence: 'High',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [94.28, 27.39],
            [95.21, 27.52],
            [95.19, 27.81],
            [94.28, 27.62],
            [94.28, 27.39],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: {
        id: 'SAR-AS-02',
        district: 'Nagaon',
        acquired: '2026-07-13T11:55:00Z',
        label: 'Potential flood inundation (Kolong/Kopili corridor)',
        confidence: 'Medium',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [92.42, 26.2],
            [93.02, 26.24],
            [93.02, 26.59],
            [92.44, 26.54],
            [92.42, 26.2],
          ],
        ],
      },
    },
  ],
};

export const FIRMS_FIRE_POINTS = [
  { id: 'FIRMS-OD-01', district: 'Mayurbhanj', lat: 21.9671, lng: 86.0835, acq_date: '2026-04-18', frp_mw: 18.4, confidence: 'high' },
  { id: 'FIRMS-OD-02', district: 'Mayurbhanj', lat: 21.9554, lng: 86.1002, acq_date: '2026-04-19', frp_mw: 11.2, confidence: 'nominal' },
  { id: 'FIRMS-OD-03', district: 'Mayurbhanj', lat: 21.7794, lng: 85.9756, acq_date: '2026-04-21', frp_mw: 14.9, confidence: 'high' },
  { id: 'FIRMS-OD-04', district: 'Mayurbhanj', lat: 21.7911, lng: 85.9912, acq_date: '2026-04-22', frp_mw: 9.8, confidence: 'nominal' },
  { id: 'FIRMS-OD-05', district: 'Mayurbhanj', lat: 22.2759, lng: 86.1915, acq_date: '2026-04-25', frp_mw: 6.4, confidence: 'low' },
  { id: 'FIRMS-UK-01', district: 'Nainital', lat: 29.3451, lng: 79.5624, acq_date: '2026-05-09', frp_mw: 24.6, confidence: 'high' },
  { id: 'FIRMS-UK-02', district: 'Nainital', lat: 29.357, lng: 79.5499, acq_date: '2026-05-11', frp_mw: 12.1, confidence: 'nominal' },
  { id: 'FIRMS-UK-03', district: 'Nainital', lat: 29.4071, lng: 79.1404, acq_date: '2026-05-13', frp_mw: 15.8, confidence: 'high' },
  { id: 'FIRMS-UK-04', district: 'Nainital', lat: 29.3955, lng: 79.1279, acq_date: '2026-05-14', frp_mw: 17.3, confidence: 'high' },
  { id: 'FIRMS-UK-05', district: 'Nainital', lat: 29.231, lng: 79.5289, acq_date: '2026-05-16', frp_mw: 5.9, confidence: 'low' },
];
