const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const isAuthenticated = require('../middleware/auth');

// Get single order details
router.get('/orders/:id', isAuthenticated, async (req, res) => {
    try {
        const order = await Order.findOne({ 
            _id: req.params.id,
            user: req.user._id
        });
        
        if (!order) {
            req.flash('error', 'Order not found');
            return res.redirect('/dashboard');
        }
        
        res.render('order-details', {
            order: order,
            user: req.user
        });
    } catch (error) {
        console.error('Error fetching order details:', error);
        req.flash('error', 'Error loading order details');
        res.redirect('/dashboard');
    }
});

module.exports = router;
