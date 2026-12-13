import api from "./client";

export const register = (podaci) => api.post("/auth/register", podaci);
export const login = (email, password) => api.post("/auth/login", { email, password });
export const logout = () => api.post("/auth/logout");
