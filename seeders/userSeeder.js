const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const bcrypt = require('bcryptjs');

// Sample user data
const users = [
  {
    username: 'admin',
    email: 'admin@example.com',
    password: 'admin123'
  },
  {
    username: 'user1',
    email: 'user1@example.com',
    password: 'password123'
  }
];

// Connect to database and seed data
const seedUsers = async () => {
  try {
    await connectDB();
    await User.deleteMany({});
    console.log('Deleted existing users');

    // Hash passwords with bcrypt
    for (let user of users) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(user.password, salt);
    }

    const createdUsers = await User.insertMany(users);
    console.log(`${createdUsers.length} users created!`);
    mongoose.disconnect();
    console.log('Database connection closed');
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedUsers();
