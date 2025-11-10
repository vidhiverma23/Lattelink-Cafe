const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const auth = require('../middleware/auth');

// Create a new order
router.post('/api/orders', async (req, res) => {
  try {
    const { items, payment, amount, email } = req.body;
    
    if (!items || !items.length || !amount) {
      return res.status(400).json({ error: 'Missing required order data' });
    }

    // Ensure all required amount fields exist
    if (!amount.subtotal || !amount.tax || !amount.total) {
      return res.status(400).json({ error: 'Missing amount details' });
    }

    // Generate a unique order number
    const orderNumber = 'ORD-' + Date.now();

    const orderData = {
      orderNumber: orderNumber, // Add orderNumber
      items,
      amount,
      payment: {
        method: payment,
        status: 'pending'
      },
      status: 'processing',
      email: email || "guest@example.com" // Ensure there's always an email
    };

    // Also set total field for backwards compatibility
    orderData.total = amount.total;

    // Add user if logged in
    if (req.user) {
      orderData.user = req.user._id;
      orderData.email = req.user.email; // Save email to the order
    }

    const order = new Order(orderData);
    await order.save();

    res.status(201).json({ 
      success: true, 
      message: 'Order created successfully',
      orderNumber: order.orderNumber,
      orderId: order._id
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to create order', details: error.message });
  }
});

// Get all orders for logged in user
router.get('/api/orders', async (req, res) => {
  try {
    // Check if user is authenticated via session
    if (!req.session || !req.session.user) {
      return res.status(401).json({ error: 'You must be logged in' });
    }

    // Find orders by both user ID and email
    const orders = await Order.find({ 
      $or: [
        { user: req.session.user.id },
        { email: req.session.user.email }
      ]
    }).sort({ createdAt: -1, date: -1 });
    
    console.log(`Found ${orders.length} orders for user: ${req.session.user.email}`);
    res.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Get a specific order by ID
router.get('/api/orders/:id', async (req, res) => {
  try {
    // Check if user is authenticated via session
    if (!req.session || !req.session.user) {
      return res.status(401).json({ error: 'You must be logged in' });
    }
    
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    // Check if the order belongs to this user by ID
    if (order.user && order.user.toString() !== req.session.user.id) {
      return res.status(403).json({ error: 'You are not authorized to view this order' });
    }
    
    res.json(order);
  } catch (error) {
    console.error('Error fetching order details:', error);
    res.status(500).json({ error: 'Failed to fetch order details' });
  }
});

// Render order details page
router.get('/orders/:id', async (req, res) => {
  try {
    // Check if user is authenticated via session
    if (!req.session || !req.session.user) {
      return res.redirect('/login?redirect=/orders/' + req.params.id);
    }
    
    const order = await Order.findById(req.params.id);
    
    if (!order) {
      return res.status(404).render('error', { message: 'Order not found' });
    }
    
    // Check if the order belongs to this user by ID
    if (order.user && order.user.toString() !== req.session.user.id) {
      return res.status(403).render('error', { message: 'You are not authorized to view this order' });
    }
    
    res.render('order-detail', { 
      user: req.session.user,
      orderId: req.params.id
    });
  } catch (error) {
    console.error('Error rendering order page:', error);
    res.status(500).render('error', { message: 'Failed to load order details' });
  }
});

module.exports = router;
