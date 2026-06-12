import { apiRequest } from './queryClient';
import { getUserId } from './session-utils';

export interface Product {
  id: number;
  title: string;
  price: string;
  msrp?: string;
  salePrice?: string;
  clearance?: boolean;
  description: string;
  category: string;
  subcategory?: string;
  image: string;
  rating: string;
  ratingCount: number;
  features?: string[];
  detailedDescription?: string;
}

export interface Review {
  id: number;
  productId: number;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
  verified: boolean;
  helpful: number;
  createdAt: Date;
}

export interface CartItem {
  id: number;
  productId: number;
  quantity: number;
  userId: string;
  customPrice?: string;
  product?: Product;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: string;
  total: string;
  status: string;
  createdAt: Date;
  items?: OrderItem[];
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  price: string;
  title: string;
  image: string;
}

export const api = {
  products: {
    getAll: async (): Promise<Product[]> => {
      const response = await apiRequest('GET', '/api/products');
      return response.json();
    },
    getById: async (id: number): Promise<Product> => {
      const response = await apiRequest('GET', `/api/products/${id}`);
      return response.json();
    },
    getReviews: async (productId: number): Promise<Review[]> => {
      const response = await apiRequest('GET', `/api/products/${productId}/reviews`);
      return response.json();
    },
  },
  
  cart: {
    getItems: async (authenticatedUserId?: string): Promise<CartItem[]> => {
      const userId = getUserId(authenticatedUserId);
      const response = await apiRequest('GET', `/api/cart?userId=${userId}`);
      return response.json();
    },
    addItem: async (productId: number, quantity: number = 1, authenticatedUserId?: string, customPrice?: number): Promise<CartItem> => {
      const userId = getUserId(authenticatedUserId);
      const response = await apiRequest('POST', '/api/cart', {
        productId,
        quantity,
        userId,
        customPrice,
      });
      return response.json();
    },
    updateItem: async (id: number, quantity: number): Promise<CartItem> => {
      const response = await apiRequest('PUT', `/api/cart/${id}`, { quantity });
      return response.json();
    },
    removeItem: async (id: number): Promise<void> => {
      await apiRequest('DELETE', `/api/cart/${id}`);
    },
  },
  
  orders: {
    getAll: async (_authenticatedUserId?: string): Promise<Order[]> => {
      // Server derives the user from the auth token; no client-supplied id
      const response = await apiRequest('GET', '/api/orders');
      return response.json();
    },
    getById: async (id: number): Promise<Order> => {
      const response = await apiRequest('GET', `/api/orders/${id}`);
      return response.json();
    },
    create: async (): Promise<Order & { newBalance?: number; message?: string }> => {
      const response = await apiRequest('POST', '/api/orders');
      return response.json();
    },
    createGuest: async (): Promise<Order & { message?: string }> => {
      const response = await apiRequest('POST', '/api/orders/guest');
      return response.json();
    },
    createGuestWithEmail: async (guestData: { email: string; displayName: string | null }): Promise<Order & { message?: string; conversionToken?: string }> => {
      const response = await apiRequest('POST', '/api/checkout/guest', {
        ...guestData,
        website: '', // honeypot field
      });
      return response.json();
    },
    convertGuestOrder: async (conversionToken: string): Promise<{ success: boolean; message: string }> => {
      const response = await apiRequest('POST', '/api/orders/convert', { conversionToken });
      return response.json();
    },
  },

  auth: {
    register: async (userData: any) => {
      const response = await apiRequest('POST', '/api/auth/register', userData);
      return response.json();
    },
    login: async (credentials: any) => {
      const response = await apiRequest('POST', '/api/auth/login', credentials);
      return response.json();
    },
    me: async () => {
      const response = await apiRequest('GET', '/api/auth/me');
      return response.json();
    },
    logout: async () => {
      localStorage.removeItem('token');
    },
    visit: async () => {
      const response = await apiRequest('POST', '/api/auth/visit');
      return response.json();
    }
  },

  spin: {
    spin: async (): Promise<{ reward: number; balance: string; message: string }> => {
      const response = await apiRequest('POST', '/api/spin');
      return response.json();
    },
    checkEligibility: async (): Promise<{ canSpin: boolean; lastSpinAt?: string; message: string }> => {
      const response = await apiRequest('GET', '/api/spin/eligibility');
      return response.json();
    },
  },

  rewards: {
    getAll: async () => {
      const response = await apiRequest('GET', '/api/rewards');
      return response.json();
    },
    complete: async (rewardId: number) => {
      const response = await apiRequest('POST', `/api/rewards/${rewardId}/complete`);
      return response.json();
    },
  }
};
