import api from "./client";

export const getTrails = (params, signal) => api.get("/trails", { params, signal });
export const getTrail = (id, signal) => api.get(`/trails/${id}`, { signal });
export const getTrailOptions = (signal) => api.get("/trails/options", { signal });
export const createTrail = (podaci) => api.post("/trails", podaci);
export const updateTrail = (id, podaci) => api.put(`/trails/${id}`, podaci);
export const deleteTrail = (id) => api.delete(`/trails/${id}`);
export const rateTrail = (id, value) => api.put(`/trails/${id}/rating`, { value });
export const addFavorite = (id) => api.post(`/trails/${id}/favorite`);
export const removeFavorite = (id) => api.delete(`/trails/${id}/favorite`);
export const getFavorites = (params, signal) => api.get("/users/me/favorites", { params, signal });
export const getComments = (id, params, signal) =>
  api.get(`/trails/${id}/comments`, { params, signal });
export const createComment = (id, podaci, slika) => {
  const data = new FormData();
  data.append("naslov", podaci.naslov.trim());
  data.append("tekst", podaci.tekst.trim());
  if (slika) data.append("slika", slika);
  return api.post(`/trails/${id}/comments`, data);
};
export const getAuthor = (id, params, signal) => api.get(`/authors/${id}`, { params, signal });
export const uploadTrailImage = (id, slika) => {
  const data = new FormData();
  data.append("slika", slika);
  return api.post(`/trails/${id}/image`, data);
};
