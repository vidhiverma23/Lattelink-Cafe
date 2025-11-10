// Cart functionality for all pages

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
  // Initialize cart count
  updateCartCount();
  
  // Add click handlers to all add-cart buttons
  document.querySelectorAll('.add-cart').forEach(button => {
    button.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      
      // Find the nearest card-product container
      const productCard = this.closest('.card-product');
      if (!productCard) return;
      
      // Extract product details
      const name = this.getAttribute('data-name');
      
      // Extract price (remove currency symbol and handle discounted prices)
      const price = parseFloat(this.getAttribute('data-price'));
      
      // Get product image URL
      const image = this.getAttribute('data-image');
      
      // Add to cart
      addToCart(name, price, image);
      
      // Show feedback
      showAddedToCartFeedback(name);
    });
  });
  
  // Add click handlers to menu page order buttons
  document.querySelectorAll('.order-btn').forEach(button => {
    button.addEventListener('click', function() {
      const name = this.getAttribute('data-name');
      const price = parseFloat(this.getAttribute('data-price'));
      const image = this.getAttribute('data-image');
      
      addToCart(name, price, image);
      
      // Show feedback
      showAddedToCartFeedback(name);
    });
  });
});

// Function to show "Added to cart" feedback
function showAddedToCartFeedback(productName) {
  // Check if notification element exists, if not create one
  let notification = document.getElementById('cart-notification');
  if (!notification) {
    notification = document.createElement('div');
    notification.id = 'cart-notification';
    notification.style.position = 'fixed';
    notification.style.top = '10px';
    notification.style.right = '10px';
    notification.style.padding = '10px 15px';
    notification.style.backgroundColor = '#4a3e2f';
    notification.style.color = 'white';
    notification.style.borderRadius = '5px';
    notification.style.zIndex = '1001';
    document.body.appendChild(notification);
  }
  
  notification.textContent = `${productName} added to cart!`;
  notification.style.display = 'block';
  
  // Hide notification after 3 seconds
  setTimeout(() => {
    notification.style.display = 'none';
  }, 3000);
}

// Function to update cart count
function updateCartCount() {
  const cartItems = JSON.parse(localStorage.getItem('cartItems') || '[]');
  const count = cartItems.reduce((total, item) => total + (item.quantity || 1), 0);
  
  // Update the count in the navbar
  const countElements = document.querySelectorAll('#cart-count');
  countElements.forEach(element => {
    element.textContent = count;
  });
  
  // Update the count in the shopping cart icon if it exists
  const shoppingCartNumber = document.querySelector('.content-shopping-cart .number');
  if (shoppingCartNumber) {
    shoppingCartNumber.textContent = `(${count})`;
  }
}

// Function to add item to cart
function addToCart(name, price, image, size = 'Medium') {
  // Get current cart items or initialize empty array
  const cartItems = JSON.parse(localStorage.getItem('cartItems') || '[]');
  
  // Check if item already exists in cart
  const existingItemIndex = cartItems.findIndex(item => 
    item.name === name && item.size === size
  );
  
  if (existingItemIndex !== -1) {
    // Item exists, increase quantity
    cartItems[existingItemIndex].quantity = (cartItems[existingItemIndex].quantity || 1) + 1;
  } else {
    // Item doesn't exist, add new item
    cartItems.push({
      name,
      price,
      image,
      quantity: 1,
      size,
      description: `Delicious ${name}`
    });
  }
  
  localStorage.setItem('cartItems', JSON.stringify(cartItems));
  
  // Update cart count
  updateCartCount();
}

// Update checkout functionality to handle errors
window.processCheckout = async function() {
  const cartItems = JSON.parse(localStorage.getItem('cartItems') || '[]');
  if (cartItems.length === 0) {
    alert('Your cart is empty!');
    return;
  }

  // Get user email from localStorage or prompt for it
  let email = localStorage.getItem('userEmail');
  if (!email) {
    email = prompt("Please enter your email address to continue with your order:");
    if (!email || !email.includes('@')) {
      alert('Valid email is required to process your order');
      return;
    }
    // Save email for future use
    localStorage.setItem('userEmail', email);
  }

  try {
    const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const tax = subtotal * 0.05; // 5% tax
    const shipping = 0; // Free shipping
    const total = subtotal + tax + shipping;

    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        items: cartItems,
        email: email,
        amount: {
          subtotal,
          tax,
          shipping,
          total
        },
        payment: 'credit-card' // Default payment method
      })
    });

    const data = await response.json();
    
    if (response.ok) {
      localStorage.removeItem('cartItems');
      updateCartCount();
      alert('Order placed successfully!');
      window.location.href = '/order-confirmation?id=' + data.orderId;
    } else {
      throw new Error(data.message || data.error || 'Error creating order');
    }
  } catch (error) {
    console.error('Order creation failed:', error);
    alert('Failed to create order: ' + error.message);
  }
};

// Make this function available globally for direct calls from HTML
window.addToCart = addToCart;
