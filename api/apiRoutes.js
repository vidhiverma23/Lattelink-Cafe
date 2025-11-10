const express = require('express');
const router = express.Router();
const User = require('../models/User');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const bcrypt = require('bcryptjs');

// User authentication middleware
const isAuthenticated = (req, res, next) => {
  if (req.session.isLoggedIn) {
    return next();
  }
  res.redirect('/login');
};

// Login route - for form submission
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;

    // Find user by username
    const user = await User.findOne({ username });

    if (!user) {
      return res.render('login', { error: 'Invalid username or password' });
    }

    // Use bcrypt to compare password
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.render('login', { error: 'Invalid username or password' });
    }

    // User authenticated, set session data
    req.session.user = {
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role
    };
    req.session.isLoggedIn = true;

    return res.redirect('/dashboard');
  } catch (err) {
    next(err);
  }
});

// Register route
router.post('/register', async (req, res, next) => {
  try {
    const { username, password, email } = req.body;

    if (!username || !password) {
      return res.render('register', { error: 'Username and password are required' });
    }

    // Check if username or email already exists
    const existingUser = await User.findOne({
      $or: [{ username }, { email }]
    });

    if (existingUser) {
      return res.render('register', {
        error: existingUser.username === username ?
          'Username already exists' : 'Email already in use'
      });
    }

    // Create new user (password will be hashed by pre-save hook)
    const newUser = new User({
      username,
      password,
      email
    });

    await newUser.save();

    // Registration successful, redirect to login page
    res.redirect('/login?registered=true');
  } catch (err) {
    next(err);
  }
});

// Update password route
router.post('/update-password', isAuthenticated, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Find user
    const user = await User.findById(req.session.user.id);

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return res.render('profile', { 
        user: req.session.user, 
        error: 'Current password is incorrect',
        success: null
      });
    }

    // Hash and update password
    user.password = newPassword;
    await user.save();

    return res.render('profile', { 
      user: req.session.user, 
      error: null,
      success: 'Password updated successfully'
    });
  } catch (err) {
    next(err);
  }
});

// Define page routes for rendering EJS templates
router.get('/', async (req, res) => {
  try {
    // Get featured menu items
    const featuredItems = await MenuItem.find({ available: true }).limit(6);
    res.render('index', { featuredItems });
  } catch (err) {
    res.status(500).render('error', { error: err.message });
  }
});

router.get('/login', (req, res) => {
  res.render('login', { error: null, registered: req.query.registered || false });
});

router.get('/register', (req, res) => {
  res.render('register', { error: null });
});

router.get('/dashboard', isAuthenticated, async (req, res) => {
  try {
    // Get user and their orders - lookup by both ID and email
    const user = await User.findById(req.session.user.id);
    const orders = await Order.find({
      $or: [
        { user: req.session.user.id },
        { email: req.session.user.email }
      ]
    })
      .populate('items.menuItem')
      .sort({ date: -1 });
    
    console.log("Orders found:", orders.length);
    
    res.render('dashboard', { 
      user: req.session.user,
      orders: orders || [] // Always pass an array even if no results
    });
  } catch (err) {
    console.error('Error fetching dashboard data:', err);
    res.status(500).render('error', { error: err.message });
  }
});

router.get('/menu', async (req, res) => {
  try {
    // Get all available menu items
    const menuItems = await MenuItem.find({ available: true });
    
    // Group items by category
    const categories = {};
    menuItems.forEach(item => {
      if (!categories[item.category]) {
        categories[item.category] = [];
      }
      categories[item.category].push(item);
    });
    
    res.render('menu', { categories });
  } catch (err) {
    res.status(500).render('error', { error: err.message });
  }
});

// Get user profile and order history
router.get('/profile', isAuthenticated, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.session.user.id })
      .populate('items.menuItem')
      .sort({ orderDate: -1 });
    
    res.render('profile', { 
      user: req.session.user, 
      orders: orders,
      error: null,
      success: null
    });
  } catch (err) {
    next(err);
  }
});

// Place new order
router.post('/place-order', isAuthenticated, async (req, res, next) => {
  try {
    const { items } = req.body;
    
    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'No items in order' });
    }
    
    // Validate and calculate total
    let totalAmount = 0;
    const orderItems = [];
    
    for (const item of items) {
      const menuItem = await MenuItem.findById(item.menuItemId);
      
      if (!menuItem || !menuItem.available) {
        return res.status(400).json({ 
          success: false, 
          message: `Item ${menuItem ? menuItem.name : 'unknown'} is not available` 
        });
      }
      
      const itemTotal = menuItem.price * item.quantity;
      totalAmount += itemTotal;
      
      orderItems.push({
        menuItem: menuItem._id,
        quantity: item.quantity,
        price: menuItem.price
      });
    }
    
    // Create new order
    const newOrder = new Order({
      user: req.session.user.id,
      items: orderItems,
      totalAmount
    });
    
    await newOrder.save();
    
    // Update user's orders array
    await User.findByIdAndUpdate(req.session.user.id, {
      $push: { orders: newOrder._id }
    });
    
    return res.json({ success: true, orderId: newOrder._id });
  } catch (err) {
    next(err);
  }
});

router.get('/gallery', (req, res) => {
  res.render('gallery');
});

router.get('/cart', isAuthenticated, async (req, res) => {
  try {
    const menuItems = await MenuItem.find({ available: true });
    res.render('cart', { menuItems });
  } catch (err) {
    res.status(500).render('error', { error: err.message });
  }
});

router.get('/contact', (req, res) => {
  res.render('contact');
});

router.get('/about', (req, res) => {
  res.render('about');
});

router.get('/blog', (req, res) => {
  res.render('blog');
});

router.get('/terms', (req, res) => {
  res.render('terms');
});

// Logout route
router.get('/logout', (req, res) => {
  // Clear session
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

module.exports = router;
