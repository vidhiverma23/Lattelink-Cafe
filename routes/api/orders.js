const express = require('express');
const router = express.Router();
const Order = require('../../models/Order');
const auth = require('../../middleware/auth');

// @route   POST api/orders
// @desc    Create a new order
// @access  Private/Public (depending on your setup)
router.post('/', async (req, res) => {
  try {
    const { items, amount, payment } = req.body;
    
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'No items in order' });
    }

    // Create new order
    const newOrder = new Order({
      items,
      amount: {
        subtotal: amount?.subtotal || 0,
        tax: amount?.tax || 0,
        shipping: amount?.shipping || 0,
        total: amount?.total || 0
      },
      total: amount?.total || 0,
      // If user is logged in, store user ID
      user: req.session.user ? req.session.user.id : null,
      email: req.session.user ? req.session.user.email : req.body.email,
      payment: {
        method: payment || 'cash',
        status: 'pending'
      }
    });

    const savedOrder = await newOrder.save();
    
    res.status(201).json({
      success: true,
      orderId: savedOrder._id,
      orderNumber: savedOrder.orderNumber,
      message: 'Order created successfully'
    });
  } catch (error) {
    console.error('Order creation error:', error);
    res.status(500).json({ message: 'Server error when creating order', error: error.message });
  }
});

// @route   GET api/orders
// @desc    Get all orders for a user
// @access  Private
router.get('/', async (req, res) => {
  try {
    // Check if user is authenticated via session
    if (!req.session || !req.session.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    
    // Find orders by user ID instead of email
    const orders = await Order.find({ user: req.session.user.id })
                             .sort({ createdAt: -1, date: -1 });
    res.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ message: 'Server error when fetching orders' });
  }
});

// @route   GET api/orders/:id
// @desc    Get order by ID
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    // Check if user is authenticated via session
    if (!req.session || !req.session.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }
    
    // Check if the order belongs to the user by user ID
    if (order.user && order.user.toString() !== req.session.user.id) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }
    
    res.json(order);
  } catch (error) {
    console.error('Error fetching order details:', error);
    res.status(500).json({ message: 'Server error when fetching order' });
  }
});

module.exports = router;
