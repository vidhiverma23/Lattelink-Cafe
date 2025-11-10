const express = require('express');
const router = express.Router();
const User = require('../models/User');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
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

// Admin authentication middleware
const isAdmin = (req, res, next) => {
  if (req.session.isLoggedIn && req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  res.status(403).render('error', { error: 'Access denied. Admin privileges required.' });
};

// Admin dashboard
router.get('/dashboard', isAdmin, async (req, res) => {
  try {
    // Get counts for display
    const userCount = await User.countDocuments();
    const orderCount = await Order.countDocuments();
    const menuItemCount = await MenuItem.countDocuments();
    
    // Get recent orders
    const recentOrders = await Order.find()
      .populate('user', 'username email')
      .populate('items.menuItem', 'name price')
      .sort({ orderDate: -1 })
      .limit(10);
    
    res.render('admin/dashboard', {
      userCount,
      orderCount,
      menuItemCount,
      recentOrders
    });
  } catch (err) {
    res.status(500).render('error', { error: err.message });
  }
});

// User management
router.get('/users', isAdmin, async (req, res) => {
  try {
    const users = await User.find().select('-password');
    res.render('admin/users', { users });
  } catch (err) {
    res.status(500).render('error', { error: err.message });
  }
});

// Edit user form
router.get('/users/:id/edit', isAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).render('error', { error: 'User not found' });
    }
    
    res.render('admin/edit-user', { user });
  } catch (err) {
    res.status(500).render('error', { error: err.message });
  }
});

// Update user
router.post('/users/:id', isAdmin, async (req, res) => {
  try {
    const { username, email, role, password } = req.body;
    
    const updateFields = {
      username,
      email,
      role
    };

    if (password) {
      // Hash password before saving
      const salt = await bcrypt.genSalt(10);
      updateFields.password = await bcrypt.hash(password, salt);
    }
    
    await User.findByIdAndUpdate(req.params.id, updateFields);
    
    res.redirect('/admin/users');
  } catch (err) {
    res.status(500).render('error', { error: err.message });
  }
});

// Menu item management
router.get('/menu-items', isAdmin, async (req, res) => {
  try {
    const menuItems = await MenuItem.find();
    res.render('admin/menu-items', { menuItems });
  } catch (err) {
    res.status(500).render('error', { error: err.message });
  }
});

// Create menu item form
router.get('/menu-items/new', isAdmin, (req, res) => {
  res.render('admin/edit-menu-item', { 
    menuItem: null,
    categories: ['coffee', 'tea', 'pastry', 'sandwich', 'dessert', 'other']
  });
});

// Edit menu item form
router.get('/menu-items/:id/edit', isAdmin, async (req, res) => {
  try {
    const menuItem = await MenuItem.findById(req.params.id);
    
    if (!menuItem) {
      return res.status(404).render('error', { error: 'Menu item not found' });
    }
    
    res.render('admin/edit-menu-item', { 
      menuItem,
      categories: ['coffee', 'tea', 'pastry', 'sandwich', 'dessert', 'other']
    });
  } catch (err) {
    res.status(500).render('error', { error: err.message });
  }
});

// Create menu item
router.post('/menu-items', isAdmin, async (req, res) => {
  try {
    const { name, description, price, category, available } = req.body;
    
    const newMenuItem = new MenuItem({
      name,
      description,
      price: parseFloat(price),
      category,
      available: available === 'on'
    });
    
    await newMenuItem.save();
    res.redirect('/admin/menu-items');
  } catch (err) {
    res.status(500).render('error', { error: err.message });
  }
});

// Update menu item
router.post('/menu-items/:id', isAdmin, async (req, res) => {
  try {
    const { name, description, price, category, available } = req.body;
    
    await MenuItem.findByIdAndUpdate(req.params.id, {
      name,
      description,
      price: parseFloat(price),
      category,
      available: available === 'on'
    });
    
    res.redirect('/admin/menu-items');
  } catch (err) {
    res.status(500).render('error', { error: err.message });
  }
});

// Delete menu item
router.post('/menu-items/:id/delete', isAdmin, async (req, res) => {
  try {
    await MenuItem.findByIdAndDelete(req.params.id);
    res.redirect('/admin/menu-items');
  } catch (err) {
    res.status(500).render('error', { error: err.message });
  }
});

// Order management
router.get('/orders', isAdmin, async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('user', 'username email')
      .populate('items.menuItem', 'name price')
      .sort({ orderDate: -1 });
    
    res.render('admin/orders', { orders });
  } catch (err) {
    res.status(500).render('error', { error: err.message });
  }
});

// Update order status
router.post('/orders/:id/status', isAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    
    await Order.findByIdAndUpdate(req.params.id, { status });
    res.redirect('/admin/orders');
  } catch (err) {
    res.status(500).render('error', { error: err.message });
  }
});

module.exports = router;
