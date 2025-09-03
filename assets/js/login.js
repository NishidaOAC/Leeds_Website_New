import { API_BASE_URL } from '/assets/js/apiConfig.js';
import { FRONT_URL } from '/assets/js/apiConfig.js';

document.addEventListener('DOMContentLoaded', async function () {
    const cameFromSignup = document.referrer.includes('signup.html');
    let shouldContinue = true;
    if(!cameFromSignup){ 
        shouldContinue = await checkUserSystem();
    }

    if(!shouldContinue) {
        window.location.href = 'signup.html';
        return;
    }
    const accessToken = localStorage.getItem('accessToken');
    
    if(accessToken){
        window.location.href = 'category-list.html';
    }
});

document.getElementById('togglePassword').addEventListener('click', function() {
    const passwordInput = document.getElementById('password');
    const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
    passwordInput.setAttribute('type', type);
    
    // Toggle eye icon between bi-eye and bi-eye-slash
    const icon = this.querySelector('i');
    icon.classList.toggle('bi-eye');
    icon.classList.toggle('bi-eye-slash');
});

async function checkUserSystem() {
    try {
        const response = await fetch(`${API_BASE_URL}/user/find/insystem`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            if (
                errorData.name === 'TokenExpiredError' ||
                errorData.message?.includes('expired') ||
                response.status === 401
            ) {
                logout();
                return false;
            }
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data.userExists
        
        // if (data && typeof data.userExists !== 'undefined') {
        //     if (!data.userExists) {
        //         window.location.href = 'signup.html';
        //         return false;
        //     }
        //     return true;
        // } else {
        //     throw new Error("Invalid API response format");
        // }
    } catch (error) {
        // window.location.href = 'signup.html';
        return false;
    }
}

function logout() {
    localStorage.removeItem('userData');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    window.location.href = 'login.html';
}

document.addEventListener('DOMContentLoaded', function () {
    // Auto-redirect if already logged in
    const accessToken = localStorage.getItem('accessToken');
    // if (accessToken) {
    //     window.location.href = '/category-list.html';
    //     return;
    // }

    // Prefill remembered username
    const savedUsername = localStorage.getItem('rememberedUsername');
    const savedPassword = localStorage.getItem('rememberedPassword');
    if (savedUsername && savedPassword) {
        document.getElementById('username').value = savedUsername;
        document.getElementById('password').value = savedPassword;
        document.getElementById('rememberMe').checked = true;
    }
});

// Handle form submission
document.getElementById('loginForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const rememberMe = document.getElementById('rememberMe').checked;
    const responseMessage = document.getElementById('loginResponseMessage');

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();
        responseMessage.style.display = 'block';

        if (response.ok) {
            // Save "remember me" username
            if (rememberMe) {
                localStorage.setItem('rememberedUsername', username);
                localStorage.setItem('rememberedPassword', password);
            } else {
                localStorage.removeItem('rememberedUsername');
                localStorage.removeItem('rememberedPassword');
            }
                localStorage.setItem('accessToken', data.accessToken);
                localStorage.setItem('refreshToken', data.refreshToken);
                localStorage.setItem('userData', JSON.stringify({
                    id: data.user.id,
                    email: data.user.email,
                    username: data.user.username,
                    role: data.user.role
                }));

            responseMessage.innerHTML = `
                <div class="alert alert-success">
                    Login successful! Redirecting...
                </div>
            `;

            setTimeout(() => {
                if (data.user.role === 'Admin') {
                    window.location.href = `${FRONT_URL}`;
                }
                 else {
                    window.location.href = '/category-list.html';
                }
            }, 1500);
        } else {
            responseMessage.innerHTML = `
                <div class="alert alert-danger">
                    ${data.message || 'Login failed. Please try again.'}
                </div>
            `;
        }
    } catch (error) {
        console.error('Error:', error);
        responseMessage.style.display = 'block';
        responseMessage.innerHTML = `
            <div class="alert alert-danger">
                An error occurred. Please try again later.
            </div>
        `;
    }
});