import { API_BASE_URL } from '/assets/js/apiConfig.js';

document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('signupForm');
    const submitButton = form.querySelector('button[type="submit"]');
    const passwordInput = form.querySelector('input[name="password"]');
    const confirmPasswordInput = form.querySelector('input[name="confirm_password"]');
    const usernameInput = form.querySelector('input[name="username"]');
    const requiredInputs = form.querySelectorAll('input[required], textarea[required]');
    
    // Initially disable the submit button
    submitButton.disabled = true;
    form.style.opacity = '0.5';
    form.querySelectorAll('input, textarea, button').forEach(element => {
        element.disabled = true;
    });

    async function checkRibbonStatus() {
        try {
            // const response = await fetch(`${API_BASE_URL}/ribbon-status`);
            // if (!response.ok) throw new Error('Network response was not ok');
            // const data = await response.json();
            // console.log(data);
            
            // // If the ribbon status indicates the form should be disabled
            // if (data.status === false) {
            //     // Show a message to the user
            //     const ribbonStatusMessage = document.createElement('div');
            //     ribbonStatusMessage.className = 'alert alert-warning';
            //     ribbonStatusMessage.textContent = 'New signups are currently disabled. Please try again later.';
            //     form.parentNode.insertBefore(ribbonStatusMessage, form);
                
            //     // Keep the form disabled
            //     return false;
            // }
            
            // Enable the form if status is good
            form.style.opacity = '1';
            form.querySelectorAll('input, textarea, button').forEach(element => {
                element.disabled = element === submitButton ? true : false;
            });
            return true;
        } catch (error) {
            console.error('Error checking ribbon status:', error);
            
            // In case of error, you might want to enable the form anyway
            // or keep it disabled based on your requirements
            form.style.opacity = '1';
            form.querySelectorAll('input, textarea, button').forEach(element => {
                element.disabled = element === submitButton ? true : false;
            });
            return true;
        }
    }

        checkRibbonStatus().then(statusOk => {
        if (!statusOk) {
            // If status is not OK, we don't need to set up the rest of the form logic
            return;
        }
        
        // Function to check if all required fields are filled
        function checkRequiredFields() {
            let allFilled = true;
            requiredInputs.forEach(input => {
                if (!input.value.trim()) {
                    allFilled = false;
                }
            });
            return allFilled;
        }
        
        // Function to check password match
        function checkPasswordMatch() {
            if (passwordInput.value && confirmPasswordInput.value) {
                if (passwordInput.value !== confirmPasswordInput.value) {
                    confirmPasswordInput.setCustomValidity("Passwords don't match");
                    return false;
                } else {
                    confirmPasswordInput.setCustomValidity('');
                    return true;
                }
            }
            return false;
        }
        
        // Function to update button state
        function updateSubmitButton() {
            const fieldsValid = checkRequiredFields();
            const passwordsMatch = checkPasswordMatch();
            
            if (fieldsValid && passwordsMatch) {
                submitButton.disabled = false;
            } else {
                submitButton.disabled = true;
            }
        }
        
        // Function to check username availability
        async function checkUsernameAvailability(username) {
            if (!username) return true; // Skip check if empty
            
            try {
                const response = await fetch(`${API_BASE_URL}/auth/usernames`);
                const data = await response.json();
                if (response.ok) {
                    return !data.usernames.includes(username);
                }
                return true; // Assume available if API fails
            } catch (error) {
                console.error('Error checking username:', error);
                return true; // Assume available if API fails
            }
        }
        
        // Add event listeners to all inputs
        form.querySelectorAll('input, textarea').forEach(input => {
            input.addEventListener('input', function() {
                if (input === passwordInput || input === confirmPasswordInput) {
                    checkPasswordMatch();
                }
                updateSubmitButton();
            });
            
            input.addEventListener('blur', function() {
                if (input === passwordInput || input === confirmPasswordInput) {
                    checkPasswordMatch();
                }
                updateSubmitButton();
            });
        });
        
        // Username availability check with debounce
        let usernameCheckTimeout;
        usernameInput.addEventListener('input', async function() {
            clearTimeout(usernameCheckTimeout);
            
            const username = this.value.trim();
            
            if (username) {
                // Show loading state
                this.setCustomValidity('Checking username...');
                const errorMsg = this.nextElementSibling || document.createElement('div');
                errorMsg.className = 'error-message text-danger small';
                this.parentNode.insertBefore(errorMsg, this.nextSibling);
                errorMsg.textContent = 'Checking username availability...';
                
                usernameCheckTimeout = setTimeout(async () => {
                    const isAvailable = await checkUsernameAvailability(username);
                    
                    if (!isAvailable) {
                        this.setCustomValidity('Username already taken');
                        errorMsg.textContent = 'Username already taken';
                    } else {
                        this.setCustomValidity('');
                        errorMsg.textContent = '';
                    }
                    
                    updateSubmitButton();
                }, 500); // 500ms debounce delay
            } else {
                this.setCustomValidity('');
                const errorMsg = this.nextElementSibling;
                if (errorMsg && errorMsg.classList.contains('error-message')) {
                    errorMsg.textContent = '';
                }
            }
        });
        
        // Initial check
        updateSubmitButton();
        
        // Form submission handler
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            if (!checkRequiredFields()) {
                alert('Please fill all required fields');
                return;
            }
            
            if (!checkPasswordMatch()) {
                alert("Passwords don't match");
                return;
            }
            
            // Final username availability check
            const isAvailable = await checkUsernameAvailability(usernameInput.value.trim());
            if (!isAvailable) {
                alert('Username is already taken. Please choose another one.');
                return;
            }
            
            // Get form data
            const formData = new FormData(this);
            const formObject = Object.fromEntries(formData.entries());
            
            try {
                // Call your backend endpoint
                const response = await fetch(`${API_BASE_URL}/user/sign-up`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(formObject)
                });
                
                const result = await response.json();
                if (!response.ok) {
                    
                    if (
                        result.name === 'TokenExpiredError' ||
                        result.message?.includes('expired') ||
                        response.status === 401
                    ) {
                        logout();
                        return false;
                    }
                    throw new Error(result.message);
                }else if (response.ok) {
                    alert('Verification email sent! Please check your inbox.');
                }
            } catch (error) {
                console.error('Error:', error);
                alert(error.message);
            }
        });
        
        // Show error message when passwords don't match
        confirmPasswordInput.addEventListener('input', function() {
            if (passwordInput.value !== confirmPasswordInput.value) {
                this.setCustomValidity("Passwords don't match");
                // Create or update error message element
                let errorMsg = this.nextElementSibling;
                if (!errorMsg || !errorMsg.classList.contains('error-message')) {
                    errorMsg = document.createElement('div');
                    errorMsg.className = 'error-message text-danger small';
                    this.parentNode.insertBefore(errorMsg, this.nextSibling);
                }
                errorMsg.textContent = "Passwords don't match";
            } else {
                this.setCustomValidity('');
                const errorMsg = this.nextElementSibling;
                if (errorMsg && errorMsg.classList.contains('error-message')) {
                    errorMsg.textContent = '';
                }
            }
        });
    });
});

document.querySelectorAll('.toggle-password').forEach(function(button) {
    button.addEventListener('click', function() {
        const input = this.parentElement.querySelector('input');
        const icon = this.querySelector('i');
        
        if (input.type === 'password') {
            input.type = 'text';
            icon.classList.remove('bi-eye');
            icon.classList.add('bi-eye-slash');
        } else {
            input.type = 'password';
            icon.classList.remove('bi-eye-slash');
            icon.classList.add('bi-eye');
        }
    });
});