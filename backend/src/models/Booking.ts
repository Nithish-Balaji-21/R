import mongoose, { Document, Schema } from 'mongoose';

export interface IBooking extends Document {
  _id: string;
  beneficiaryId: string;
  shopId: string;
  distributorId: string;
  bookingDate: Date;
  timeSlot: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no-show';
  items: {
    rice: number;
    wheat: number;
    oil: number;
    sugar: number;
    dal: number;
  };
  totalAmount: number;
  paymentStatus: 'pending' | 'paid' | 'free';
  qrCode?: string;
  notes?: string;
  completedAt?: Date;
  cancelledAt?: Date;
  cancellationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const BookingSchema = new Schema<IBooking>({
  beneficiaryId: {
    type: String,
    required: true,
    ref: 'User',
    index: true
  },
  shopId: {
    type: String,
    required: true,
    ref: 'Shop',
    index: true
  },
  distributorId: {
    type: String,
    required: true,
    ref: 'User',
    index: true
  },
  bookingDate: {
    type: Date,
    required: true,
    index: true
  },
  timeSlot: {
    type: String,
    required: true,
    enum: ['09:00-10:00', '10:00-11:00', '11:00-12:00', '12:00-13:00', '14:00-15:00', '15:00-16:00', '16:00-17:00', '17:00-18:00']
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'completed', 'cancelled', 'no-show'],
    default: 'pending',
    index: true
  },
  items: {
    rice: { type: Number, default: 0 },
    wheat: { type: Number, default: 0 },
    oil: { type: Number, default: 0 },
    sugar: { type: Number, default: 0 },
    dal: { type: Number, default: 0 }
  },
  totalAmount: {
    type: Number,
    default: 0
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'free'],
    default: 'free'
  },
  qrCode: String,
  notes: String,
  completedAt: Date,
  cancelledAt: Date,
  cancellationReason: String
}, {
  timestamps: true
});

// Compound indexes for efficient queries
BookingSchema.index({ beneficiaryId: 1, bookingDate: -1 });
BookingSchema.index({ shopId: 1, bookingDate: 1, timeSlot: 1 });
BookingSchema.index({ distributorId: 1, status: 1 });
BookingSchema.index({ status: 1, bookingDate: 1 });

export const Booking = mongoose.model<IBooking>('Booking', BookingSchema);
