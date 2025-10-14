import axios from 'axios'
import AWS from 'aws-sdk'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

// Configure AWS S3
const s3 = new AWS.S3({
  accessKeyId: import.meta.env.VITE_AWS_ACCESS_KEY_ID,
  secretAccessKey: import.meta.env.VITE_AWS_SECRET_ACCESS_KEY,
  region: import.meta.env.VITE_AWS_REGION || 'us-east-1'
})

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getProfile: () => api.get('/auth/profile'),
}

// Products API
export const productsAPI = {
  getAll: (page = 1, limit = 12, search = '') => 
    api.get(`/products?page=${page}&limit=${limit}&search=${search}`),
  getById: (id) => api.get(`/products/${id}`),
  create: (productData) => api.post('/products', productData),
  update: (id, productData) => api.put(`/products/${id}`, productData),
  delete: (id) => api.delete(`/products/${id}`),
}

// Orders API
export const ordersAPI = {
  create: (orderData) => api.post('/orders', orderData),
  getMyOrders: () => api.get('/orders/my-orders'),
  getById: (id) => api.get(`/orders/${id}`),
  updateStatus: (id, status) => api.patch(`/orders/${id}/status`, { status }),
}

// Payments API
export const paymentsAPI = {
  initiateSTKPush: (paymentData) => api.post('/payments/stk-push', paymentData),
  verifyPayment: (checkoutRequestId) => api.get(`/payments/verify/${checkoutRequestId}`),
}

// Feedback API
export const feedbackAPI = {
  submit: (feedbackData) => api.post('/feedback', feedbackData),
  getAll: () => api.get('/feedback'),
}

// Admin API
export const adminAPI = {
  getSalesReport: (period = 'daily') => api.get(`/admin/sales-report?period=${period}`),
  getLowStockAlerts: () => api.get('/admin/low-stock'),
  getDashboardStats: () => api.get('/admin/dashboard-stats'),
}

// S3 Upload API
export const uploadAPI = {
  uploadToS3: async (file, folder = 'products') => {
    const fileName = `${folder}/${Date.now()}-${file.name}`
    const uploadParams = {
      Bucket: import.meta.env.VITE_S3_BUCKET_NAME,
      Key: fileName,
      Body: file,
      ContentType: file.type,
      ACL: 'public-read'
    }
    
    try {
      const result = await s3.upload(uploadParams).promise()
      return result.Location
    } catch (error) {
      console.error('S3 upload error:', error)
      throw error
    }
  }
}

export default api