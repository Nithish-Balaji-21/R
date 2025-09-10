import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { Notification } from '../models/Notification';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
}

interface UserLocation {
  latitude: number;
  longitude: number;
}

// Store connected users for real-time notifications
const connectedUsers = new Map<string, AuthenticatedSocket>();

export const setupWebSocket = (io: Server): void => {
  // Authentication middleware for Socket.IO
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
      const user = await User.findById(decoded.userId);
      
      if (!user || !user.isActive) {
        return next(new Error('Invalid user'));
      }

      socket.userId = user._id.toString();
      socket.userRole = user.role;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    console.log(`👤 User ${socket.userId} connected (${socket.userRole})`);

    // Store connected user
    if (socket.userId) {
      connectedUsers.set(socket.userId, socket);
    }

    // Join room based on user role
    if (socket.userRole) {
      socket.join(socket.userRole);
    }

    // Handle user location updates (for beneficiaries)
    socket.on('update_location', async (location: UserLocation) => {
      if (socket.userId && socket.userRole === 'beneficiary') {
        try {
          await User.findByIdAndUpdate(socket.userId, {
            'address.coordinates.latitude': location.latitude,
            'address.coordinates.longitude': location.longitude
          });
          console.log(`📍 Updated location for user ${socket.userId}`);
        } catch (error) {
          console.error('Error updating user location:', error);
        }
      }
    });

    // Handle shop status updates from distributors
    socket.on('shop_status_update', async (data: { shopId: string; isOpen: boolean }) => {
      if (socket.userRole === 'distributor') {
        try {
          await notifyNearbyBeneficiaries(data.shopId, data.isOpen, socket.userId!);
        } catch (error) {
          console.error('Error handling shop status update:', error);
        }
      }
    });

    // Handle marking notifications as read
    socket.on('mark_notification_read', async (notificationId: string) => {
      try {
        await Notification.findByIdAndUpdate(notificationId, {
          isRead: true,
          readAt: new Date()
        });
        socket.emit('notification_read_confirmed', notificationId);
      } catch (error) {
        console.error('Error marking notification as read:', error);
      }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`👤 User ${socket.userId} disconnected`);
      if (socket.userId) {
        connectedUsers.delete(socket.userId);
      }
    });
  });
};

// Function to send real-time notification to specific user
export const sendNotificationToUser = async (
  userId: string,
  notification: {
    type: string;
    title: string;
    message: string;
    data?: any;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
  }
): Promise<void> => {
  try {
    // Save notification to database
    const newNotification = new Notification({
      recipientId: userId,
      ...notification,
      priority: notification.priority || 'medium'
    });
    await newNotification.save();

    // Send real-time notification if user is connected
    const userSocket = connectedUsers.get(userId);
    if (userSocket) {
      userSocket.emit('notification', {
        id: newNotification._id,
        ...notification,
        createdAt: newNotification.createdAt
      });

      // Mark as delivered
      await Notification.findByIdAndUpdate(newNotification._id, {
        isDelivered: true,
        deliveredAt: new Date()
      });
    }
  } catch (error) {
    console.error('Error sending notification to user:', error);
  }
};

// Function to notify nearby beneficiaries when a shop opens/closes
export const notifyNearbyBeneficiaries = async (
  shopId: string,
  isOpen: boolean,
  distributorId: string
): Promise<void> => {
  try {
    const Shop = require('../models/Shop').Shop;
    const shop = await Shop.findById(shopId);
    
    if (!shop) return;

    const radiusKm = parseInt(process.env.NOTIFICATION_RADIUS_KM || '5');
    
    // Find nearby beneficiaries using geospatial query
    const nearbyBeneficiaries = await User.find({
      role: 'beneficiary',
      isActive: true,
      'address.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [shop.address.coordinates.longitude, shop.address.coordinates.latitude]
          },
          $maxDistance: radiusKm * 1000 // Convert km to meters
        }
      }
    });

    const notificationData = {
      type: isOpen ? 'shop_opened' : 'shop_closed',
      title: isOpen ? '🏪 Shop Opened!' : '🏪 Shop Closed',
      message: isOpen 
        ? `${shop.name} is now open for bookings. Book your slot now!`
        : `${shop.name} has closed for today.`,
      data: {
        shopId: shop._id,
        shopName: shop.name,
        shopAddress: shop.address,
        distributorId,
        isOpen
      },
      priority: isOpen ? 'high' : 'medium'
    } as const;

    // Send notifications to all nearby beneficiaries
    const notificationPromises = nearbyBeneficiaries.map(beneficiary => 
      sendNotificationToUser(beneficiary._id.toString(), notificationData)
    );

    await Promise.all(notificationPromises);

    console.log(`📢 Notified ${nearbyBeneficiaries.length} beneficiaries about shop ${isOpen ? 'opening' : 'closing'}`);

  } catch (error) {
    console.error('Error notifying nearby beneficiaries:', error);
  }
};

// Function to broadcast system announcements
export const broadcastSystemAnnouncement = async (
  announcement: {
    title: string;
    message: string;
    targetRole?: 'admin' | 'distributor' | 'beneficiary';
    priority?: 'low' | 'medium' | 'high' | 'urgent';
  }
): Promise<void> => {
  try {
    const users = await User.find({
      role: announcement.targetRole ? announcement.targetRole : { $in: ['admin', 'distributor', 'beneficiary'] },
      isActive: true
    });

    const notificationData = {
      type: 'system_announcement',
      title: announcement.title,
      message: announcement.message,
      priority: announcement.priority || 'medium'
    };

    const notificationPromises = users.map(user =>
      sendNotificationToUser(user._id.toString(), notificationData)
    );

    await Promise.all(notificationPromises);

    console.log(`📢 Broadcasted system announcement to ${users.length} users`);

  } catch (error) {
    console.error('Error broadcasting system announcement:', error);
  }
};

export { connectedUsers };
