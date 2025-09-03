document.addEventListener('DOMContentLoaded', async function () {
    const userData = localStorage.getItem('userData');
    const loginText = document.getElementById('loginText');
    const logoutItem = document.getElementById('logoutItem');
    const cartItem = document.getElementById('cartItem');
    const userLink = document.getElementById('userLink');
    const user = userData ? JSON.parse(userData) : null;
    const ordersItem = document.getElementById('ordersItem');
    const scndlogoutItem = document.getElementById('scndlogoutItem');
    const scndcartItem = document.getElementById('scndcartItem');
    const scndordersItem = document.getElementById('scndordersItem');
    const scndloginText = document.getElementById('scndloginText');
    const scnduserLink = document.getElementById('scnduserLink');
    console.log(scndlogoutItem);
    
    
    if (userData) {
        if (logoutItem) logoutItem.style.display = 'inline-block';
        if (cartItem) cartItem.style.display = 'inline-block';
        if (ordersItem) ordersItem.style.display = 'inline-block';
        if (scndlogoutItem) scndlogoutItem.style.display = 'inline-block';
        if (scndcartItem) scndcartItem.style.display = 'inline-block';
        if (scndordersItem) scndordersItem.style.display = 'inline-block';
        
        if (loginText || scndloginText) {
            loginText.textContent = user.username || 'User';
            // scndloginText.textContent = user.username || 'User';
        }
        if (userLink || scnduserLink) {
            userLink.setAttribute('href', 'profile.html');
            scnduserLink.setAttribute('href', 'profile.html');
        }
    } else {
        if (logoutItem) {
            logoutItem.style.display = 'none';
        }
        if (loginText) {
            loginText.textContent = 'Login';
        }
        if (userLink) {
            userLink.setAttribute('href', 'login.html');
        }
    }
});

document.addEventListener('DOMContentLoaded', function() {
    const logoutLink = document.querySelector('#logoutItem a');
    
    if (logoutLink) {
        logoutLink.addEventListener('click', function(e) {
            e.preventDefault();
            logout();
        });
    }
});

function logout() {
    console.log("Logging out...");
    localStorage.removeItem('userData');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    window.location.href = 'login.html';
    // Add your logout logic here
}