import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth endpoints
export const register = (userData) => api.post('/auth/register', userData);
export const login = (credentials) => api.post('/auth/login', credentials);

// Product endpoints
export const getProducts = (params) => api.get('/products', { params });
export const getProduct = (id) => api.get(`/products/${id}`);
export const createProduct = (productData) => api.post('/products', productData);
export const updateProduct = (id, productData) => api.put(`/products/${id}`, productData);
export const deleteProduct = (id) => api.delete(`/products/${id}`);

// Order endpoints
export const createOrder = (orderData) => api.post('/orders', orderData);
export const getMyOrders = () => api.get('/orders/my-orders');
export const getOrder = (id) => api.get(`/orders/${id}`);
export const updateOrderStatus = (id, status) => api.patch(`/orders/${id}/status`, { status });

// Feedback endpoints
export const submitFeedback = (feedbackData) => api.post('/feedback', feedbackData);
export const getMyFeedback = () => api.get('/feedback/my-feedback');
export const getAllFeedback = () => api.get('/feedback');

// Admin endpoints
export const getSalesSummary = (params) => api.get('/admin/sales-summary', { params });
export const getLowStock = (threshold) => api.get('/admin/low-stock', { params: { threshold } });
export const getAllOrders = () => api.get('/admin/orders');
export const getDashboardStats = () => api.get('/admin/dashboard-stats');

// Payment endpoints
export const initiateSTKPush = (paymentData) => api.post('/payments/stk-push', paymentData);
export const getPaymentStatus = (orderId) => api.get(`/payments/status/${orderId}`);

// Upload endpoints
export const uploadImage = (file) => {
  const formData = new FormData();
  formData.append('image', file);
  return api.post('/uploads/image', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
};

export const deleteImage = (key) => api.delete('/uploads/image', { data: { key } });

export default api;
