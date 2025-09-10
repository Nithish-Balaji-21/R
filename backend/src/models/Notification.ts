import mongoose, { Document, Schema } from 'mongoose';

export interface INotification extends Document {
  _id: string;
  recipientId: string;
  senderId?: string;
  type: 'shop_opened' | 'shop_closed' | 'booking_confirmed' | 'booking_cancelled' | 'inventory_alert' | 'system_announcement';
  title: string;
  message: string;
  data?: any;
  isRead: boolean;
  isDelivered: boolean;
  deliveredAt?: Date;
  readAt?: Date;
  expiresAt?: Date;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>({
  recipientId: {
    type: String,
    required: true,
    ref: 'User',
    index: true
  },
  senderId: {
    type: String,
    ref: 'User'
  },
  type: {
    type: String,
    enum: ['shop_opened', 'shop_closed', 'booking_confirmed', 'booking_cancelled', 'inventory_alert', 'system_announcement'],
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true
  },
  data: {
    type: Schema.Types.Mixed
  },
  isRead: {
    type: Boolean,
    default: false,
    index: true
  },
  isDelivered: {
    type: Boolean,
    default: false
  },
  deliveredAt: Date,
  readAt: Date,
  expiresAt: {
    type: Date,
    index: { expireAfterSeconds: 0 }
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
NotificationSchema.index({ recipientId: 1, createdAt: -1 });
NotificationSchema.index({ isRead: 1, recipientId: 1 });
NotificationSchema.index({ type: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', NotificationSchema);
