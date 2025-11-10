const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Order = require('../models/Order'); // Added Order model
const bcrypt = require('bcryptjs');

// Caesar Cipher functions
function caesarCipher(str, shift) {
  shift = (shift % 26 + 26) % 26; // Normalize shift value
  let result = '';
  for (let i = 0; i < str.length; i++) {
    let charCode = str.charCodeAt(i);
    if (charCode >= 65 && charCode <= 90) { // Uppercase letters
      charCode = ((charCode - 65 + shift) % 26) + 65;
    } else if (charCode >= 97 && charCode <= 122) { // Lowercase letters
      charCode = ((charCode - 97 + shift) % 26) + 97;
    }
    result += String.fromCharCode(charCode);
  }
  return result;
}

function encryptPassword(password) {
  return caesarCipher(password, 5); // Shift by 5 for encryption
}

function decryptPassword(encryptedPassword) {
  return caesarCipher(encryptedPassword, -5); // Shift back by -5 for decryption
}

// Middleware to check if user is logged in
function isAuthenticated(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  res.redirect('/login');
}

// ✅ Update user email
router.post('/user/update-email', isAuthenticated, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    // Get current user to access their old email
    const currentUser = await User.findById(req.session.user.id);
    const oldEmail = currentUser.email;

    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser && existingUser._id.toString() !== req.session.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Email is already in use'
      });
    }

    // Update email in DB
    const updatedUser = await User.findByIdAndUpdate(
      req.session.user.id,
      { email },
      { new: true }
    );

    // Update all orders associated with this user
    // 1. Update by user ID reference
    const userIdUpdateResult = await Order.updateMany(
      { user: req.session.user.id },
      { email: email }
    );
    
    // 2. Update by old email (for orders without user ID reference)
    const emailUpdateResult = await Order.updateMany(
      { email: oldEmail },
      { email: email }
    );

    console.log(`Email update results - By ID: ${userIdUpdateResult.modifiedCount} orders, By Email: ${emailUpdateResult.modifiedCount} orders`);

    // Update session and save
    req.session.user.email = updatedUser.email;
    req.session.save();

    return res.status(200).json({
      success: true,
      message: `Email updated successfully. Updated ${userIdUpdateResult.modifiedCount + emailUpdateResult.modifiedCount} orders with new email.`
    });
  } catch (error) {
    console.error('Error updating email:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update email'
    });
  }
});

// ✅ Update username
router.post('/user/update-username', isAuthenticated, async (req, res) => {
  try {
    const { username } = req.body;

    if (!username) {
      return res.status(400).json({
        success: false,
        message: 'Username is required'
      });
    }

    // Check if username already exists
    const existingUser = await User.findOne({ username });
    if (existingUser && existingUser._id.toString() !== req.session.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Username is already in use'
      });
    }

    // Update username in DB
    const updatedUser = await User.findByIdAndUpdate(
      req.session.user.id,
      { username },
      { new: true }
    );

    // Update session and save
    req.session.user.username = updatedUser.username;
    req.session.save();

    return res.status(200).json({
      success: true,
      message: 'Username updated successfully'
    });
  } catch (error) {
    console.error('Error updating username:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update username'
    });
  }
});

module.exports = router;
