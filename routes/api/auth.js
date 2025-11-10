const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../../models/User'); // Assuming you have a User model

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid credentials' });
    }

    // Set user session
    req.session.isLoggedIn = true;
    req.session.user = {
      id: user._id,
      name: user.username,
      email: user.email
    };

    res.json({ success: true, user: req.session.user });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    // Check if user already exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ msg: 'User already exists' });
    }
    
    // Create new user
    user = new User({
      username,
      email,
      password
    });
    
    // Encrypt password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    
    // Save user
    await user.save();
    
    // Set user session
    req.session.isLoggedIn = true;
    req.session.user = {
      id: user._id,
      name: user.username,
      email: user.email
    };
    
    res.json({ success: true, user: req.session.user });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// @route   GET /api/auth/logout
// @desc    Logout user
// @access  Private
router.get('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      return res.status(500).json({ msg: 'Error logging out' });
    }
    res.json({ success: true, msg: 'Logged out successfully' });
  });
});

// @route   GET /api/auth/user
// @desc    Get current user
// @access  Private
router.get('/user', (req, res) => {
  if (req.session.isLoggedIn) {
    return res.json({ user: req.session.user });
  }
  res.status(401).json({ msg: 'Not authenticated' });
});

module.exports = router;
