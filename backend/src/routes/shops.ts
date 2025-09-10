import express from 'express';
import { Shop } from '../models/Shop';
import { User } from '../models/User';
import { authenticateToken, authorizeRoles } from '../middleware/auth';
import { sendNotificationToUser, notifyNearbyBeneficiaries } from '../services/websocket';

const router = express.Router();

// @route   GET /api/shops
// @desc    Get all shops (with location filtering for beneficiaries)
// @access  Private
router.get('/', authenticateToken, async (req: any, res: any) => {
  try {
    const { latitude, longitude, radius = 10 } = req.query;
    let query: any = { isActive: true };

    // For beneficiaries, show only nearby shops
    if (req.user?.role === 'beneficiary' && latitude && longitude) {
      query['address.coordinates'] = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: parseFloat(radius) * 1000 // Convert km to meters
        }
      };
    }

    // For distributors, show only their shops
    if (req.user?.role === 'distributor') {
      query.distributorId = req.userId;
    }

    const shops = await Shop.find(query)
      .populate('distributorId', 'firstName lastName phone email')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: shops.length,
      data: shops
    });
  } catch (error) {
    console.error('Get shops error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching shops'
    });
  }
});

// @route   POST /api/shops
// @desc    Create a new shop
// @access  Private (Distributor, Admin)
router.post('/', authenticateToken, authorizeRoles('distributor', 'admin'), async (req: any, res: any) => {
  try {
    const shopData = {
      ...req.body,
      distributorId: req.user?.role === 'distributor' ? req.userId : req.body.distributorId
    };

    const shop = await Shop.create(shopData);
    await shop.populate('distributorId', 'firstName lastName phone email');

    res.status(201).json({
      success: true,
      message: 'Shop created successfully',
      data: shop
    });
  } catch (error) {
    console.error('Create shop error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating shop'
    });
  }
});

// @route   PUT /api/shops/:id/status
// @desc    Update shop open/close status
// @access  Private (Distributor, Admin)
router.put('/:id/status', authenticateToken, authorizeRoles('distributor', 'admin'), async (req: any, res: any) => {
  try {
    const { isOpen } = req.body;
    const shop = await Shop.findById(req.params.id);

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Shop not found'
      });
    }

    // Check if user owns this shop (for distributors)
    if (req.user?.role === 'distributor' && shop.distributorId !== req.userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this shop'
      });
    }

    // Update shop status
    shop.isOpen = isOpen;
    if (isOpen) {
      shop.lastOpened = new Date();
    } else {
      shop.lastClosed = new Date();
      shop.capacity.currentBookings = 0; // Reset daily bookings
    }

    await shop.save();

    // Notify nearby beneficiaries about shop status change
    await notifyNearbyBeneficiaries(shop._id.toString(), isOpen, req.userId);

    // Get connected Socket.IO instance
    const io = req.app.get('io');
    
    // Broadcast to all connected clients
    io.emit('shop_status_changed', {
      shopId: shop._id,
      shopName: shop.name,
      isOpen,
      address: shop.address,
      distributorId: shop.distributorId
    });

    res.json({
      success: true,
      message: `Shop ${isOpen ? 'opened' : 'closed'} successfully`,
      data: shop
    });
  } catch (error) {
    console.error('Update shop status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating shop status'
    });
  }
});

// @route   PUT /api/shops/:id/inventory
// @desc    Update shop inventory
// @access  Private (Distributor, Admin)
router.put('/:id/inventory', authenticateToken, authorizeRoles('distributor', 'admin'), async (req: any, res: any) => {
  try {
    const { inventory } = req.body;
    const shop = await Shop.findById(req.params.id);

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Shop not found'
      });
    }

    // Check if user owns this shop (for distributors)
    if (req.user?.role === 'distributor' && shop.distributorId !== req.userId) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this shop'
      });
    }

    shop.inventory = { ...shop.inventory, ...inventory };
    await shop.save();

    // Check for low inventory alerts
    const lowStockItems = Object.entries(shop.inventory).filter(([_, quantity]) => quantity < 10);
    
    if (lowStockItems.length > 0) {
      await sendNotificationToUser(shop.distributorId, {
        type: 'inventory_alert',
        title: '⚠️ Low Inventory Alert',
        message: `Low stock for: ${lowStockItems.map(([item]) => item).join(', ')}`,
        data: {
          shopId: shop._id,
          lowStockItems
        },
        priority: 'high'
      });
    }

    res.json({
      success: true,
      message: 'Inventory updated successfully',
      data: shop
    });
  } catch (error) {
    console.error('Update inventory error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating inventory'
    });
  }
});

// @route   GET /api/shops/:id
// @desc    Get single shop
// @access  Private
router.get('/:id', authenticateToken, async (req: any, res: any) => {
  try {
    const shop = await Shop.findById(req.params.id)
      .populate('distributorId', 'firstName lastName phone email');

    if (!shop) {
      return res.status(404).json({
        success: false,
        message: 'Shop not found'
      });
    }

    res.json({
      success: true,
      data: shop
    });
  } catch (error) {
    console.error('Get shop error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching shop'
    });
  }
});

export default router;
