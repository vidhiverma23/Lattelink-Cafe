// Cart functionality
let cart = [];

function addToCart(itemId, name, price) {
  // Check if item already in cart
  const existingItem = cart.find(item => item.menuItemId === itemId);
  
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({
      menuItemId: itemId,
      name: name,
      price: price,
      quantity: 1
    });
  }
  
  // Update cart display
  updateCartDisplay();
  
  // Show notification
  showNotification(`${name} added to cart`);
}

function updateCartDisplay() {
  const cartContainer = document.getElementById('cart-items');
  const cartTotal = document.getElementById('cart-total');
  
  if (!cartContainer || !cartTotal) return;
  
  // Clear current items
  cartContainer.innerHTML = '';
  
  // Calculate total
  let total = 0;
  
  // Add each item to cart display
  cart.forEach(item => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;
    
    const itemElement = document.createElement('div');
    itemElement.className = 'cart-item';
    itemElement.innerHTML = `
      <div class="cart-item-name">${item.name}</div>
      <div class="cart-item-quantity">
        <button onclick="updateQuantity('${item.menuItemId}', ${item.quantity - 1})">-</button>
        <span>${item.quantity}</span>
        <button onclick="updateQuantity('${item.menuItemId}', ${item.quantity + 1})">+</button>
      </div>
      <div class="cart-item-price">$${itemTotal.toFixed(2)}</div>
      <button class="remove-item" onclick="removeFromCart('${item.menuItemId}')">✕</button>
    `;
    
    cartContainer.appendChild(itemElement);
  });
  
  // Update cart count badge
  const cartCount = document.getElementById('cart-count');
  if (cartCount) {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = totalItems;
    cartCount.style.display = totalItems > 0 ? 'block' : 'none';
  }
  
  // Update total
  cartTotal.textContent = `$${total.toFixed(2)}`;
  
  // Local storage save
  localStorage.setItem('cart', JSON.stringify(cart));
}

function updateQuantity(itemId, newQuantity) {
  if (newQuantity <= 0) {
    removeFromCart(itemId);
    return;
  }
  
  const item = cart.find(item => item.menuItemId === itemId);
  if (item) {
    item.quantity = newQuantity;
    updateCartDisplay();
  }
}

function removeFromCart(itemId) {
  cart = cart.filter(item => item.menuItemId !== itemId);
  updateCartDisplay();
}

function showNotification(message) {
  const notification = document.createElement('div');
  notification.className = 'notification';
  notification.textContent = message;
  
  document.body.appendChild(notification);
  
  // Remove after animation
  setTimeout(() => {
    notification.classList.add('hide');
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 500);
  }, 2000);
}

function placeOrder() {
  if (cart.length === 0) {
    showNotification('Your cart is empty');
    return;
  }
  
  // Send to server
  fetch('/place-order', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ items: cart })
  })
  .then(response => response.json())
  .then(data => {
    if (data.success) {
      showNotification('Order placed successfully!');
      cart = [];
      updateCartDisplay();
      
      // Redirect to order confirmation
      setTimeout(() => {
        window.location.href = `/dashboard`;
      }, 1500);
    } else {
      showNotification('Error: ' + data.message);
    }
  })
  .catch(error => {
    showNotification('Error placing order');
    console.error('Order error:', error);
  });
}

// Initialize cart from localStorage
document.addEventListener('DOMContentLoaded', () => {
  const savedCart = localStorage.getItem('cart');
  if (savedCart) {
    cart = JSON.parse(savedCart);
    updateCartDisplay();
  }
  
  // Tab navigation
  const tabs = document.querySelectorAll('.tab');
  const tabContents = document.querySelectorAll('.tab-content');
  
  if (tabs.length > 0) {
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-tab');
        
        // Update active tab
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        // Update active content
        tabContents.forEach(content => {
          if (content.id === target) {
            content.classList.add('active');
          } else {
            content.classList.remove('active');
          }
        });
      });
    });
  }
});
