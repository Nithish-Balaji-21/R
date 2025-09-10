import mongoose, { Document, Schema } from 'mongoose';

export interface IShop extends Document {
  _id: string;
  name: string;
  distributorId: string;
  address: {
    street: string;
    city: string;
    state: string;
    pincode: string;
    coordinates: {
      latitude: number;
      longitude: number;
    };
  };
  contact: {
    phone: string;
    email?: string;
  };
  isOpen: boolean;
  operatingHours: {
    open: string;
    close: string;
    days: string[];
  };
  capacity: {
    maxBeneficiariesPerDay: number;
    currentBookings: number;
  };
  inventory: {
    rice: number;
    wheat: number;
    oil: number;
    sugar: number;
    dal: number;
  };
  lastOpened?: Date;
  lastClosed?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ShopSchema = new Schema<IShop>({
  name: {
    type: String,
    required: true,
    trim: true
  },
  distributorId: {
    type: String,
    required: true,
    ref: 'User',
    index: true
  },
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    coordinates: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true }
    }
  },
  contact: {
    phone: { type: String, required: true },
    email: String
  },
  isOpen: {
    type: Boolean,
    default: false,
    index: true
  },
  operatingHours: {
    open: { type: String, required: true },
    close: { type: String, required: true },
    days: [{ type: String, enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] }]
  },
  capacity: {
    maxBeneficiariesPerDay: { type: Number, default: 100 },
    currentBookings: { type: Number, default: 0 }
  },
  inventory: {
    rice: { type: Number, default: 0 },
    wheat: { type: Number, default: 0 },
    oil: { type: Number, default: 0 },
    sugar: { type: Number, default: 0 },
    dal: { type: Number, default: 0 }
  },
  lastOpened: Date,
  lastClosed: Date,
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for performance and geospatial queries
ShopSchema.index({ distributorId: 1 });
ShopSchema.index({ isOpen: 1 });
ShopSchema.index({ 'address.coordinates': '2dsphere' });
ShopSchema.index({ isActive: 1 });

export const Shop = mongoose.model<IShop>('Shop', ShopSchema);
