const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const User = require('../models/User'); // Assuming you have a User model
const isAuthenticated = require('../middleware/auth'); // Assuming you have auth middleware
const bcrypt = require('bcryptjs');

// Get user dashboard with recent orders
router.get('/dashboard', isAuthenticated, async (req, res) => {
    try {
        // Find user's orders using both user ID and email for more reliable results
        const orders = await Order.find({
            $or: [
                { user: req.user._id },
                { userEmail: req.user.email }
            ]
        })
            .sort({ date: -1 })
            .limit(10); // Limit to 10 recent orders
        
        console.log("Fetched orders:", orders.length);
        
        res.render('dashboard', {
            user: req.user,
            orders: orders || [] // Ensure we always pass an array even if no orders
        });
    } catch (error) {
        console.error('Error fetching dashboard data:', error);
        res.status(500).render('error', { 
            message: 'Error loading dashboard',
            error: error
        });
    }
});

// Update password route
router.post('/user/update-password', isAuthenticated, async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword } = req.body;
        
        // Get user from database
        const user = await User.findById(req.user._id);
        
        // Verify current password using bcrypt
        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            req.flash('error', 'Current password is incorrect');
            return res.redirect('/dashboard');
        }
        
        // Check if new passwords match
        if (newPassword !== confirmPassword) {
            req.flash('error', 'New passwords do not match');
            return res.redirect('/dashboard');
        }
        
        // Hash new password and update
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(newPassword, salt);
        await user.save();
        
        req.flash('success', 'Password updated successfully');
        res.redirect('/dashboard');
    } catch (error) {
        req.flash('error', 'Failed to update password');
        res.redirect('/dashboard');
    }
});

// Add other user-related routes here

module.exports = router;
