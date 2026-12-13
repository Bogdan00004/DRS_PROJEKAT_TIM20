import api from "./client";

export const getMe = () => api.get("/users/me");
export const updateMe = (podaci) => api.put("/users/me", podaci);

export const uploadAvatar = (fajl) => {
  const forma = new FormData();
  forma.append("slika", fajl);
  return api.post("/users/me/avatar", forma);
};

export const sendRoleRequest = () => api.post("/users/me/role-request");
export const getMyRoleRequest = () => api.get("/users/me/role-request");
