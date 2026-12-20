import { httpClient, USE_MOCK, API_BASE_URL } from './client';
import { mockApi } from './mockAdapter';

const liveApi = {
  listClaims: async (params) => (await httpClient.get('/claims', { params })).data,
  getClaim: async (claimId) => (await httpClient.get(`/claims/${claimId}`)).data,
  createClaim: async (payload) => (await httpClient.post('/claims', payload)).data,
  updateClaim: async (claimId, patch) => (await httpClient.patch(`/claims/${claimId}`, patch)).data,
  listAttestations: async (claimId) =>
    (await httpClient.get(`/claims/${claimId}/attestations`)).data,
  createAttestation: async (claimId, payload) =>
    (await httpClient.post(`/claims/${claimId}/attestations`, payload)).data,
  getEvidence: async (claimId) => (await httpClient.get(`/claims/${claimId}/evidence`)).data,
  getScore: async (claimId) => (await httpClient.get(`/claims/${claimId}/score`)).data,
  getGeospatial: async (claimId) => (await httpClient.get(`/claims/${claimId}/geospatial`)).data,
  verifyClaim: async (claimId, shortHash) =>
    (await httpClient.get(`/verify/${claimId}`, { params: shortHash ? { h: shortHash } : {} }))
      .data,
  getDashboardSummary: async () => (await httpClient.get('/dashboard/summary')).data,
  getParcelsGeoJson: async () => (await httpClient.get('/parcels/geojson')).data,
  downloadPacketPdf: async (claimId) => {
    const res = await httpClient.get(`/claims/${claimId}/packet.pdf`, { responseType: 'blob' });
    return res.data;
  },
  resetDemoData: () => {},
};

export const api = USE_MOCK ? mockApi : liveApi;
export { USE_MOCK, API_BASE_URL };
