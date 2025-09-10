import { io, Socket } from 'socket.io-client';
import { apiClient } from './api';

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  data?: any;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  createdAt: string;
}

interface ShopStatusUpdate {
  shopId: string;
  shopName: string;
  isOpen: boolean;
  address: any;
  distributorId: string;
}

class WebSocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  // Event listeners
  private notificationListeners: ((notification: Notification) => void)[] = [];
  private shopStatusListeners: ((update: ShopStatusUpdate) => void)[] = [];
  private connectionListeners: (() => void)[] = [];
  private disconnectionListeners: (() => void)[] = [];

  connect(): void {
    if (this.socket?.connected) return;

    const token = localStorage.getItem('accessToken');
    if (!token) {
      console.warn('No access token found, cannot connect to WebSocket');
      return;
    }

    this.socket = io(import.meta.env.VITE_WS_URL || 'http://localhost:5000', {
      auth: { token },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: this.reconnectDelay,
    });

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('✅ Connected to WebSocket server');
      this.reconnectAttempts = 0;
      this.connectionListeners.forEach(listener => listener());
    });

    this.socket.on('disconnect', (reason) => {
      console.log('❌ Disconnected from WebSocket server:', reason);
      this.disconnectionListeners.forEach(listener => listener());
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ WebSocket connection error:', error);
      this.reconnectAttempts++;
      
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error('Max reconnection attempts reached');
      }
    });

    // Real-time notification handler
    this.socket.on('notification', (notification: Notification) => {
      console.log('📢 New notification received:', notification);
      this.notificationListeners.forEach(listener => listener(notification));
      
      // Show browser notification if permission granted
      this.showBrowserNotification(notification);
    });

    // Shop status change handler
    this.socket.on('shop_status_changed', (update: ShopStatusUpdate) => {
      console.log('🏪 Shop status changed:', update);
      this.shopStatusListeners.forEach(listener => listener(update));
    });

    // Notification read confirmation
    this.socket.on('notification_read_confirmed', (notificationId: string) => {
      console.log('✅ Notification marked as read:', notificationId);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Update user location (for beneficiaries)
  updateLocation(latitude: number, longitude: number): void {
    if (this.socket?.connected) {
      this.socket.emit('update_location', { latitude, longitude });
    }
  }

  // Update shop status (for distributors)
  updateShopStatus(shopId: string, isOpen: boolean): void {
    if (this.socket?.connected) {
      this.socket.emit('shop_status_update', { shopId, isOpen });
    }
  }

  // Mark notification as read
  markNotificationAsRead(notificationId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('mark_notification_read', notificationId);
    }
  }

  // Show browser notification
  private async showBrowserNotification(notification: Notification): Promise<void> {
    if (!('Notification' in window)) return;

    if (Notification.permission === 'granted') {
      new Notification(notification.title, {
        body: notification.message,
        icon: '/favicon.ico',
        tag: notification.id,
        requireInteraction: notification.priority === 'urgent',
      });
    } else if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        this.showBrowserNotification(notification);
      }
    }
  }

  // Event listener management
  onNotification(listener: (notification: Notification) => void): () => void {
    this.notificationListeners.push(listener);
    return () => {
      this.notificationListeners = this.notificationListeners.filter(l => l !== listener);
    };
  }

  onShopStatusChange(listener: (update: ShopStatusUpdate) => void): () => void {
    this.shopStatusListeners.push(listener);
    return () => {
      this.shopStatusListeners = this.shopStatusListeners.filter(l => l !== listener);
    };
  }

  onConnection(listener: () => void): () => void {
    this.connectionListeners.push(listener);
    return () => {
      this.connectionListeners = this.connectionListeners.filter(l => l !== listener);
    };
  }

  onDisconnection(listener: () => void): () => void {
    this.disconnectionListeners.push(listener);
    return () => {
      this.disconnectionListeners = this.disconnectionListeners.filter(l => l !== listener);
    };
  }

  // Connection status
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  // Request browser notification permission
  async requestNotificationPermission(): Promise<NotificationPermission> {
    if (!('Notification' in window)) {
      console.warn('Browser does not support notifications');
      return 'denied';
    }

    return await Notification.requestPermission();
  }
}

export const webSocketService = new WebSocketService();
export type { Notification, ShopStatusUpdate };
