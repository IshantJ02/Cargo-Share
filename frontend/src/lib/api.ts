import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' }
});

// Attach token from localStorage
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('cargoshare_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Containers
export const getContainers = (params?: Record<string, string>) => api.get('/containers', { params });
export const getNearbyContainers = (lat: number, lng: number, radius?: number) =>
  api.get('/containers/nearby', { params: { lat, lng, radius } });
export const getRecommended = (lat: number, lng: number, date?: string) =>
  api.get('/containers/recommended', { params: { lat, lng, date } });
export const getContainer = (id: string) => api.get(`/containers/${id}`);
export const createContainer = (data: any) => api.post('/containers', data);
export const updateContainer = (id: string, data: any) => api.put(`/containers/${id}`, data);

// Bookings
export const createBooking = (data: any) => api.post('/bookings', data);
export const getBookings = (params?: Record<string, string>) => api.get('/bookings', { params });
export const confirmBooking = (id: string, data: any) => api.put(`/bookings/${id}/confirm`, data);
export const cancelBooking = (id: string) => api.put(`/bookings/${id}/cancel`);

// Payments
export const createPaymentOrder = (bookingId: string) => api.post('/payments/create-order', { bookingId });
export const verifyPayment = (data: any) => api.post('/payments/verify', data);
export const getInvoice = (bookingId: string) => api.get(`/payments/invoice/${bookingId}`);

// Admin
export const getLSPApplications = (params?: Record<string, string>) => api.get('/admin/lsp-applications', { params });
export const approveLSP = (id: string) => api.put(`/admin/lsp/${id}/approve`);
export const rejectLSP = (id: string) => api.put(`/admin/lsp/${id}/reject`);
export const getAnalytics = () => api.get('/admin/analytics');
export const getUsers = (params?: Record<string, string>) => api.get('/admin/users', { params });

// Messages
export const getConversations = () => api.get('/messages/conversations');
export const getMessages = (bookingId: string) => api.get(`/messages/${bookingId}`);

export default api;
