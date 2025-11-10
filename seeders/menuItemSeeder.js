const mongoose = require('mongoose');
const connectDB = require('../config/db');
const MenuItem = require('../models/MenuItem');

// Sample menu items data
const menuItems = [
  {
    name: 'Espresso',
    description: 'Strong black coffee made by forcing steam through ground coffee beans',
    price: 2.50,
    category: 'coffee',
    image: 'espresso.jpg',
    available: true
  },
  {
    name: 'Cappuccino',
    description: 'Espresso with steamed milk foam',
    price: 3.50,
    category: 'coffee',
    image: 'cappuccino.jpg',
    available: true
  },
  {
    name: 'Latte',
    description: 'Espresso with steamed milk',
    price: 4.00,
    category: 'coffee',
    image: 'latte.jpg',
    available: true
  },
  {
    name: 'Green Tea',
    description: 'Traditional Japanese green tea',
    price: 3.00,
    category: 'tea',
    image: 'green-tea.jpg',
    available: true
  },
  {
    name: 'Croissant',
    description: 'Buttery, flaky French pastry',
    price: 2.75,
    category: 'pastry',
    image: 'croissant.jpg',
    available: true
  },
  {
    name: 'Chocolate Cake',
    description: 'Rich chocolate layer cake with frosting',
    price: 5.50,
    category: 'dessert',
    image: 'chocolate-cake.jpg',
    available: true
  }
];

// Connect to database and seed data
const seedMenuItems = async () => {
  try {
    // Connect to the database
    await connectDB();
    
    // Clear existing records
    await MenuItem.deleteMany({});
    console.log('Deleted existing menu items');
    
    // Insert new records
    const createdItems = await MenuItem.insertMany(menuItems);
    console.log(`${createdItems.length} menu items created!`);
    
    // Disconnect from database
    mongoose.disconnect();
    console.log('Database connection closed');
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

// Run the seeder
seedMenuItems();
