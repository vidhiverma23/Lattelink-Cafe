console.log("Login Script");

document.getElementById('login').addEventListener('click', function(event) {
    event.preventDefault();
    console.log("Function Called");

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const messageDiv = document.getElementById('message');

    fetch('/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({
            username: username,
            password: password
        })
    })
    .then(response => {
        // Check if the response is a redirect to dashboard
        if (response.redirected) {
            window.location.href = response.url;
            return;
        }
        return response.json();
    })
    .then(data => {
        if (data && data.success) {
            // Store user info in localStorage for order tracking
            if (data.user) {
                localStorage.setItem('userEmail', data.user.email);
            }
            window.location.href = '/dashboard';
        } else if (data) {
            messageDiv.textContent = data.message || "Login failed";
            messageDiv.style.color = 'red';
        }
    })
    .catch(error => {
        console.error('Login error:', error);
        messageDiv.textContent = "An error occurred";
        messageDiv.style.color = 'red';
    });
});
