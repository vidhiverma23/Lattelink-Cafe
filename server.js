const express = require('express');
const path = require('path');
const session = require('express-session');
const fs = require('fs');
const apiRoutes = require('./api/apiRoutes');
const logger = require('./middlewares/logger');
const errorHandler = require('./middlewares/errorHandler');
const connectDB = require('./config/db'); // Import the database connection
const ordersRoutes = require('./routes/orders'); // Import orders routes
//routers



// Create express app
const app = express();

// Connect to MongoDB
connectDB();

// Ensure views directory exists
const viewsDir = path.join(__dirname, 'views');
if (!fs.existsSync(viewsDir)) {
  fs.mkdirSync(viewsDir, { recursive: true });
}

// Configure EJS as templating engine
app.set('view engine', 'ejs');
app.set('views', viewsDir);

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(logger);

// Set up session middleware
app.use(session({
  secret: 'your-secret-key',
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // Set to true if using HTTPS
}));

// Make user data available to all templates
app.use((req, res, next) => {
  res.locals.isLoggedIn = req.session.isLoggedIn;
  res.locals.user = req.session.user;
  next();
});

// Routes
app.use('/', apiRoutes);
app.use(ordersRoutes); // Use orders routes

// Register API routes
app.use('/api/users', require('./routes/api/users')); // Make sure the users API route is properly registered
app.use('/api/auth', require('./routes/api/auth'));
app.use('/api/orders', require('./routes/api/orders'));

// Create users.json file if it doesn't exist
const modelsDir = path.join(__dirname, 'models');
const usersFilePath = path.join(modelsDir, 'users.json');

if (!fs.existsSync(modelsDir)) {
  fs.mkdirSync(modelsDir, { recursive: true });
}

if (!fs.existsSync(usersFilePath)) {
  fs.writeFileSync(usersFilePath, JSON.stringify([
    {
      "username": "admin",
      "password": "admin123",
      "email": "admin@example.com"
    }
  ], null, 2));
}

// Handle 404 errors
app.use((req, res) => {
  res.status(404).render('404', { 
    title: '404 Not Found',
    message: 'The page you are looking for does not exist.'
  });
});

// Error handler middleware (should be last)
app.use(errorHandler);

// Start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});