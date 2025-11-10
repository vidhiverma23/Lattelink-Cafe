const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const auth = require('../../middleware/auth');
const User = require('../../models/User');
const Order = require('../../models/Order'); // Added Order model

// @route   PUT api/users/update-email
// @desc    Update user email
// @access  Private
router.put('/update-email', auth, async (req, res) => {
  try {
    const { email } = req.body;
    
    // Validate the new email
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }
    
    // Get the current user to access their old email
    const currentUser = await User.findById(req.user.id);
    const oldEmail = currentUser.email;
    
    // Check if email is already in use
    const existingUser = await User.findOne({ email });
    if (existingUser && existingUser._id.toString() !== req.user.id) {
      return res.status(400).json({ message: 'Email already in use' });
    }
    
    // Update the user
    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { email },
      { new: true }
    ).select('-password');

    // Update orders with user reference
    await Order.updateMany(
      { user: req.user.id },
      { email: email }
    );

    // Update orders with old email (handle orders without user reference)
    await Order.updateMany(
      { email: oldEmail },
      { email: email }
    );
    
    // Update session data
    if (req.session && req.session.user) {
      req.session.user.email = email;
      await new Promise((resolve) => req.session.save(resolve));
    }
    
    res.json({ 
      user: updatedUser, 
      message: 'Email updated successfully',
      newEmail: email, // Send the new email back to the client
      oldEmail: oldEmail // Send the old email for reference
    });
  } catch (error) {
    console.error('Update email error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT api/users/update-username
// @desc    Update username
// @access  Private
router.put('/update-username', auth, async (req, res) => {
  try {
    const { username } = req.body;
    
    // Validate the new username
    if (!username) {
      return res.status(400).json({ message: 'Username is required' });
    }
    
    // Check if username is already in use
    const existingUser = await User.findOne({ username });
    if (existingUser && existingUser._id.toString() !== req.user.id) {
      return res.status(400).json({ message: 'Username already in use' });
    }
    
    // Update the user
    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      { username },
      { new: true }
    ).select('-password');
    
    // Update session data if available
    if (req.session && req.session.user) {
      req.session.user.username = username;
      await new Promise((resolve) => req.session.save(resolve));
    }
    
    res.json({ 
      user: updatedUser, 
      message: 'Username updated successfully'
    });
  } catch (error) {
    console.error('Update username error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;