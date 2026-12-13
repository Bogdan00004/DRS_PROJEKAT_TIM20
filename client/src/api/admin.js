import api from "./client";

// params: { page, per_page, uloga, q }
export const getUsers = (params) => api.get("/admin/users", { params });
export const deleteUser = (id) => api.delete(`/admin/users/${id}`);

// status: NA_CEKANJU | ODOBREN | ODBIJEN, bez statusa vraca sve
export const getRoleRequests = (status) =>
  api.get("/admin/role-requests", { params: status ? { status } : {} });
export const approveRequest = (id) => api.post(`/admin/role-requests/${id}/approve`);
export const rejectRequest = (id, razlog) => api.post(`/admin/role-requests/${id}/reject`, { razlog });
