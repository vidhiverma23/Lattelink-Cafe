const express = require('express');
const router = express.Router();
const Order = require('../models/Order');

// Route to display dashboard with user's orders
router.get('/dashboard', async (req, res) => {
    try {
        // Fetch orders based on both user ID and email
        const orders = await Order.find({
            $or: [
                { user: req.session.user.id },
                { email: req.session.user.email }
            ]
        }).sort({ date: -1 });
        
        console.log(`Dashboard: Found ${orders.length} orders for user ${req.session.user.email}`);
        
        res.render('dashboard', {
            user: req.session.user,
            orders: orders
        });
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.render('dashboard', {
            user: req.session.user,
            orders: [],
            error: 'Unable to fetch orders'
        });
    }
});

module.exports = router;
