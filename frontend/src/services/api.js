import axios from "axios";

const API_BASE_URL = "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth APIs
export const authAPI = {
  signup: (data) => api.post("/auth/signup", data),
  login: (data) => api.post("/auth/login", data),
  getProfile: () => api.get("/auth/profile"),
  checkEmail: (data) => api.post("/auth/check-email", data),
};

// Product APIs
export const productAPI = {
  getAll: (category) =>
    api.get(`/products${category ? `?category=${category}` : ""}`),
  getById: (id) => api.get(`/products/${id}`),
};

// Cart APIs
export const cartAPI = {
  get: () => api.get("/cart"),
  add: (productId, quantity, details = {}) =>
    api.post("/cart/add", { productId, quantity, ...details }),
  update: (productId, quantity) =>
    api.put("/cart/update", { productId, quantity }),
  remove: (productId) => api.delete(`/cart/remove/${productId}`),
  clear: () => api.delete("/cart/clear"),
};

// Order APIs
export const orderAPI = {
  place: (data) => api.post("/orders/place", data),
  getMyOrders: () => api.get("/orders/my-orders"),
};

// Restaurant APIs
export const restaurantAPI = {
  // Public
  getAll: (cuisine, search) => {
    const params = new URLSearchParams();
    if (cuisine && cuisine !== "All") params.append("cuisine", cuisine);
    if (search && search.trim()) params.append("search", search.trim());
    return api.get(`/restaurants?${params.toString()}`);
  },
  getById: (id) => api.get(`/restaurants/${id}`),

  // Admin — Restaurant
  create: (data) => api.post("/restaurants", data),
  update: (id, data) => api.put(`/restaurants/${id}`, data),
  delete: (id) => api.delete(`/restaurants/${id}`),

  // Admin — Menu Section
  addSection: (id, data) => api.post(`/restaurants/${id}/sections`, data),
  updateSection: (id, sectionId, data) =>
    api.put(`/restaurants/${id}/sections/${sectionId}`, data),
  deleteSection: (id, sectionId) =>
    api.delete(`/restaurants/${id}/sections/${sectionId}`),

  // Admin — Menu Items
  addItem: (id, sectionId, data) =>
    api.post(`/restaurants/${id}/sections/${sectionId}/items`, data),
  updateItem: (id, sectionId, itemId, data) =>
    api.put(`/restaurants/${id}/sections/${sectionId}/items/${itemId}`, data),
  deleteItem: (id, sectionId, itemId) =>
    api.delete(`/restaurants/${id}/sections/${sectionId}/items/${itemId}`),
};

export default api;
