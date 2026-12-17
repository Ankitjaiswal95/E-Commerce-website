export type Role = 'customer' | 'admin';
export interface User { id: string; name: string; email: string; role: Role }
export interface Product { _id: string; name: string; description: string; price: number; category: string; stock: number; image: string; featured: boolean }
export interface CartItem { product: Product; quantity: number }
export interface OrderItem { name: string; price: number; quantity: number; image: string }
export interface Address { name: string; address: string; city: string; postalCode: string; country: string }
export interface Order { _id: string; items: OrderItem[]; shippingAddress: Address; status: 'placed' | 'processing' | 'shipped' | 'delivered' | 'cancelled'; paymentStatus: 'pending' | 'paid'; total: number; createdAt: string }
