import type { Product, CartItem, Order, User } from './types';
import axios, { type AxiosRequestConfig } from 'axios';

const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const client = axios.create({ baseURL: base });

client.interceptors.request.use(config => {
  const token = localStorage.getItem('shop_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

async function request<T>(path: string, options: AxiosRequestConfig = {}): Promise<T> {
  try {
    const response = await client.request<T>({ ...options, url: path });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError<{ message?: unknown }>(error)) {
      const message = error.response?.data?.message;
      throw new Error(typeof message === 'string' ? message : error.message || 'Request failed');
    }
    throw error;
  }
}

export const api = {
  register: (data: { name: string; email: string; password: string }) => request<{ token: string; user: User }>('/auth/register', { method: 'POST', data }),
  login: (data: { email: string; password: string }) => request<{ token: string; user: User }>('/auth/login', { method: 'POST', data }),
  me: () => request<{ user: User }>('/auth/profile'),
  products: (query = '') => request<{ products: Product[] }>(`/products${query}`),
  product: (id: string) => request<{ product: Product }>(`/products/${id}`),
  createProduct: (data: Omit<Product, '_id'>) => request<{ product: Product }>('/products', { method: 'POST', data }),
  updateProduct: (id: string, data: Partial<Product>) => request<{ product: Product }>(`/products/${id}`, { method: 'PUT', data }),
  deleteProduct: (id: string) => request<void>(`/products/${id}`, { method: 'DELETE' }),
  cart: () => request<{ cart: CartItem[] }>('/cart'),
  addCart: (productId: string, quantity = 1) => request<{ cart: CartItem[] }>('/cart', { method: 'POST', data: { productId, quantity } }),
  updateCart: (itemId: string, quantity: number) => request<{ cart: CartItem[] }>(`/cart/${itemId}`, { method: 'PUT', data: { quantity } }),
  removeCart: (itemId: string) => request<{ cart: CartItem[] }>(`/cart/${itemId}`, { method: 'DELETE' }),
  createOrder: (shippingAddress: { name: string; address: string; city: string; postalCode: string; country: string }) => request<{ order: Order }>('/orders', { method: 'POST', data: shippingAddress }),
  orders: () => request<{ orders: Order[] }>('/orders/my-orders'),
  adminOrders: () => request<{ orders: Order[] }>('/orders'),
  users: () => request<{ users: User[] }>('/admin/users'),
  adminStats: () => request<{ stats: { products: number; users: number; orders: number; sales: number } }>('/admin/stats'),
  updateUser: (id: string, role: 'customer' | 'admin') => request<{ user: User }>(`/admin/users/${id}`, { method: 'PUT', data: { role } }),
  deleteUser: (id: string) => request<void>(`/admin/users/${id}`, { method: 'DELETE' }),
  updateOrderStatus: (id: string, status: Order['status']) => request<{ order: Order }>(`/orders/${id}/status`, { method: 'PUT', data: { status } })
};
