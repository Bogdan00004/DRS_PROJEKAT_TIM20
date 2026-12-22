import api from "./client";

export const getTrails = (params, signal) => api.get("/trails", { params, signal });
export const getTrail = (id, signal) => api.get(`/trails/${id}`, { signal });
export const getTrailOptions = (signal) => api.get("/trails/options", { signal });
export const createTrail = (podaci) => api.post("/trails", podaci);
export const updateTrail = (id, podaci) => api.put(`/trails/${id}`, podaci);
export const deleteTrail = (id) => api.delete(`/trails/${id}`);
export const uploadTrailImage = (id, slika) => {
  const data = new FormData();
  data.append("slika", slika);
  return api.post(`/trails/${id}/image`, data);
};
