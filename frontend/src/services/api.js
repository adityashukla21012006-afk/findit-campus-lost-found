import axios from "axios";

const apiClient = axios.create({
  baseURL: "/api",
});

function authConfig(token) {
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
}

export async function registerUser(payload) {
  const { data } = await apiClient.post("/auth/register", payload);
  return data;
}

export async function loginUser(payload) {
  const { data } = await apiClient.post("/auth/login", payload);
  return data;
}

export async function fetchItems(params = {}) {
  const { data } = await apiClient.get("/items", { params });
  return data;
}

export async function createItem(payload, token) {
  const { data } = await apiClient.post("/items", payload, authConfig(token));
  return data;
}

export async function updateItem(itemId, payload, token) {
  const { data } = await apiClient.put(`/items/${itemId}`, payload, authConfig(token));
  return data;
}

export async function deleteItem(itemId, token) {
  await apiClient.delete(`/items/${itemId}`, authConfig(token));
}

export async function fetchItemMatches(itemId) {
  const { data } = await apiClient.get(`/items/${itemId}/matches`);
  return data;
}

export async function createClaim(payload, token) {
  const { data } = await apiClient.post("/claims", payload, authConfig(token));
  return data;
}

export async function fetchMyClaims(token) {
  const { data } = await apiClient.get("/claims/my", authConfig(token));
  return data;
}

export async function fetchAdminDashboard(token) {
  const { data } = await apiClient.get("/admin/dashboard", authConfig(token));
  return data;
}

export async function fetchAdminUsers(token) {
  const { data } = await apiClient.get("/admin/users", authConfig(token));
  return data;
}

export async function fetchAdminItems(token) {
  const { data } = await apiClient.get("/admin/items", authConfig(token));
  return data;
}

export async function fetchAdminClaims(token) {
  const { data } = await apiClient.get("/admin/claims", authConfig(token));
  return data;
}

export async function reviewClaim(claimId, payload, token) {
  const { data } = await apiClient.put(`/admin/claims/${claimId}`, payload, authConfig(token));
  return data;
}
