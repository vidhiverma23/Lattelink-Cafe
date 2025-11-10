const express = require('express');
const router = express.Router();
const Order = require('../models/Order');

// API route to create orders
router.post('/orders', async (req, res) => {
  try {
    const { items, email, amount, payment } = req.body;
    
    // Validate email
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Generate order number (timestamp + random digits)
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    const orderNumber = `ORD-${timestamp}-${random}`;
    
    // Create order data object
    const orderData = {
      orderNumber,
      email,
      date: new Date(),
      status: 'pending',
      amount,
      items: items.map(item => ({
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        currency: item.currency // Added currency field
      }))
    };
    
    // Add user ID if the user is logged in
    if (req.session && req.session.user) {
    }
    
    // Create new order
    const newOrder = new Order(orderData);
    
    await newOrder.save();
    
    // Return success with order ID and number
    res.status(201).json({
      success: true,
      orderId: newOrder._id,
      orderNumber
    });
  } catch (error) {
    console.error('Order creation error:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

module.exports = router;
