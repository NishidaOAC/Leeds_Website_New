import { API_BASE_URL } from '/assets/js/apiConfig.js';

document.addEventListener('DOMContentLoaded', function() {
    // Initialize the page
    Promise.all([
        fetchCartData(),
        displayUserDetails()
    ]).catch(error => {
        console.error('Initialization error:', error);
    });
});

async function displayUserDetails() {
    try {
        const userData = JSON.parse(localStorage.getItem('userData'));
        
        if (!userData || !userData.id) {
            document.getElementById('user-details').innerHTML = `
                <div class="alert alert-warning">
                    Please log in to view your details
                </div>
            `;
            return;
        }
        
        const accessToken = localStorage.getItem('accessToken');
        if (!accessToken) {
            throw new Error('No access token found');
        }

        // Fetch user details by ID from your API
        const response = await fetch(`${API_BASE_URL}/user/${userData.id}`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            
            // Check for token expired error
            if (errorData.name === 'TokenExpiredError' || 
                errorData.message?.includes('expired') || 
                response.status === 401) {
                logoutUser();
                return; // Exit the function
            }
            
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const userDetails = await response.json();
        let currentView = 'profile';
        // Function to render user details in view mode
        const renderViewMode = () => {
            return `
                <div class="user-profile-container">
                    <div class="user-detail-section">
                        <div class="user-detail-item">
                            <div class="user-detail-label">Account Holder</div>
                            <div class="user-detail-value">
                                ${userDetails.user || userDetails.username || '<span class="placeholder-text">Not provided</span>'}
                                ${userDetails.isVerified ? '<span class="verification-badge">Verified</span>' : ''}
                            </div>
                        </div>
                        <div class="user-detail-item">
                            <div class="user-detail-label">Email Address</div>
                            <div class="user-detail-value">${userDetails.email || '<span class="placeholder-text">Not provided</span>'}</div>
                        </div>
                        <div class="user-detail-item">
                            <div class="user-detail-label">Phone Number</div>
                            <div class="user-detail-value">${userDetails.phoneNumber || '<span class="placeholder-text">Not provided</span>'}</div>
                        </div>
                        <div class="user-detail-item">
                            <div class="user-detail-label">Member Since</div>
                            <div class="user-detail-value">${userDetails.createdAt ? new Date(userDetails.createdAt).toLocaleDateString() : '<span class="placeholder-text">Unknown</span>'}</div>
                        </div>
                    </div>

                    ${userDetails.designation || userDetails.companyName ? `
                    <div class="user-detail-section">
                        <h4 class="section-title">Professional Information</h4>
                        ${userDetails.designation ? `
                        <div class="user-detail-item">
                            <div class="user-detail-label">Designation</div>
                            <div class="user-detail-value">${userDetails.designation}</div>
                        </div>
                        ` : ''}
                        ${userDetails.companyName ? `
                        <div class="user-detail-item">
                            <div class="user-detail-label">Company Name</div>
                            <div class="user-detail-value">${userDetails.companyName}</div>
                        </div>
                        ` : ''}
                        ${userDetails.companyPhone ? `
                        <div class="user-detail-item">
                            <div class="user-detail-label">Company Phone</div>
                            <div class="user-detail-value">${userDetails.companyPhone}</div>
                        </div>
                        ` : ''}
                        ${userDetails.companyAddress ? `
                        <div class="user-detail-item">
                            <div class="user-detail-label">Company Address</div>
                            <div class="user-detail-value">${userDetails.companyAddress}</div>
                        </div>
                        ` : ''}
                        ${userDetails.website ? `
                        <div class="user-detail-item">
                            <div class="user-detail-label">Website</div>
                            <div class="user-detail-value">
                                <a href="${userDetails.website.startsWith('http') ? userDetails.website : 'https://' + userDetails.website}" target="_blank" rel="noopener noreferrer">
                                    ${userDetails.website}
                                </a>
                            </div>
                        </div>
                        ` : ''}
                    </div>
                    ` : ''}

                    <div class="user-actions text-center mt-4">
                        <button id="edit-profile-btn" class="btn btn-outline-primary mr-2">Profile</button>
                        <button class="btn btn-outline-secondary" id="change-password-btn">Change Password</button>
                    </div>
                `;
        };

        // Initial render in view mode
        document.getElementById('user-details').innerHTML = renderViewMode();

        // Replace your current switchToChangePassword() function and related code with this:

        function showChangePasswordModal() {
            // Create modal HTML
            const modalHTML = `
                <div class="modal fade" id="changePasswordModal" tabindex="-1" aria-labelledby="changePasswordModalLabel" aria-hidden="true">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="changePasswordModalLabel">Change Password</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                            </div>
                            <div class="modal-body">
                                <form id="resetPasswordForm">
                                    <div class="mb-3">
                                        <label for="currentPassword" class="form-label">Current Password</label>
                                        <input type="password" class="form-control" id="currentPassword" required>
                                    </div>
                                    <div class="mb-3">
                                        <label for="newPassword" class="form-label">New Password</label>
                                        <input type="password" class="form-control" id="newPassword" required minlength="8">
                                        <div class="form-text">Password must be at least 8 characters long</div>
                                    </div>
                                    <div class="mb-3">
                                        <label for="confirmPassword" class="form-label">Confirm Password</label>
                                        <input type="password" class="form-control" id="confirmPassword" required>
                                    </div>
                                </form>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                                <button type="submit" form="resetPasswordForm" class="btn btn-primary">Update Password</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            // Add modal to body
            document.body.insertAdjacentHTML('beforeend', modalHTML);
            
            // Initialize Bootstrap modal
            const modal = new bootstrap.Modal(document.getElementById('changePasswordModal'));
            modal.show();
            
            // Handle form submission
            document.getElementById('resetPasswordForm').addEventListener('submit', async function(e) {
                e.preventDefault();
                
                const oldPassword = document.getElementById('currentPassword').value;
                const newPassword = document.getElementById('newPassword').value;
                const confirmPassword = document.getElementById('confirmPassword').value;
                
                // Validation
                if (newPassword !== confirmPassword) {
                    alert('New passwords do not match!');
                    return;
                }
                
                if (newPassword.length < 8) {
                    alert('Password must be at least 8 characters long');
                    return;
                }
                
                try {
                    const accessToken = localStorage.getItem('accessToken');
                    const userData = JSON.parse(localStorage.getItem('userData'));
                    const userId = userData.id
                    // Show loading state
                    const submitBtn = document.querySelector('button[type="submit"].btn.btn-primary');
                    submitBtn.disabled = true;
                    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Updating...';
                    
                    // Call API to change password
                    const response = await fetch(`${API_BASE_URL}/user/changepassword/${userId}`, {
                        method: 'PATCH',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${accessToken}`
                        },
                        body: JSON.stringify({
                            oldPassword,
                            newPassword
                        })
                    });
                    
                    if (!response.ok) {
                        const errorData = await response.json().catch(() => ({}));
                        
                        // Check for token expired error
                        if (errorData.name === 'TokenExpiredError' || 
                            errorData.message?.includes('expired') || 
                            response.status === 401) {
                            logoutUser();
                            return; // Exit the function
                        }
                        
                        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
                    }
                    console.log(response);
                    
                    // Success
                    alert('Password updated successfully!');
                    modal.hide();
                    
                    // Remove modal from DOM after hiding
                    document.getElementById('changePasswordModal').remove();
                    
                } catch (error) {
                    console.error('Error changing password:', error);
                    alert(error.message || 'An error occurred while changing password');
                    
                    // Reset submit button
                    const submitBtn = document.querySelector('button[type="submit"].btn.btn-primary');
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Update Password';
                }
            });
            
            // Clean up modal when closed
            document.getElementById('changePasswordModal').addEventListener('hidden.bs.modal', function() {
                this.remove();
            });
        }

        // Update your button click handler to use the modal
        document.addEventListener('click', function(e) {
            if (e.target && e.target.id === 'edit-profile-btn') {
                e.preventDefault();
                window.location.href = 'profile.html';
            }
            if (e.target && e.target.textContent === 'Change Password') {
                e.preventDefault();
                showChangePasswordModal();
            }
        });

        // Add this CSS to your styles
        const modalStyle = document.createElement('style');
        modalStyle.textContent = `
            .modal-content {
                border-radius: 10px;
                border: none;
                box-shadow: 0 5px 20px rgba(0,0,0,0.2);
            }
            
            .modal-header {
                background-color: #d32f2f;
                color: white;
                border-radius: 10px 10px 0 0;
            }
            
            .btn-close {
                filter: invert(1);
            }
            
            .modal-footer {
                border-top: 1px solid #eee;
            }
            
            .form-control:focus {
                border-color: #d32f2f;
                box-shadow: 0 0 0 0.25rem rgba(211, 47, 47, 0.25);
            }
            
            .btn-primary {
                background-color: #d32f2f;
                border-color: #d32f2f;
            }
            
            .btn-primary:hover {
                background-color: #b71c1c;
                border-color: #b71c1c;
            }
        `;
        document.head.appendChild(modalStyle);

        // Add event listener for edit button
        document.addEventListener('click', function(e) {
            if (e.target && e.target.id === 'edit-profile-btn') {
                e.preventDefault(); // Prevent default behavior (if any)
                window.location.href = 'profile.html';
            }
        });


        // Add this CSS to your stylesheet
        const style = document.createElement('style');
        style.textContent = `
            .user-profile-container {
                background: #ffffff;
                border-radius: 12px;
                padding: 25px;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
                max-width: 800px;
                margin: 0 auto;
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                border: 1px solid #e0e0e0;
            }

            .section-title {
                color: #d32f2f; /* Red */
                font-size: 1.2rem;
                margin-bottom: 20px;
                padding-bottom: 10px;
                border-bottom: 1px solid #f5f5f5;
                font-weight: 600;
            }

            .user-detail-item {
                display: flex;
                margin-bottom: 16px;
                flex-wrap: wrap;
                align-items: center;
                background: #fafafa;
                padding: 12px 15px;
                border-radius: 8px;
                transition: all 0.3s ease;
            }

            .user-detail-item:hover {
                background: #f5f5f5;
            }

            .user-detail-label {
                font-weight: 500;
                color: #616161; /* Dark gray */
                width: 200px;
                flex-shrink: 0;
                font-size: 0.95rem;
            }

            .user-detail-value {
                color: #424242; /* Darker gray */
                flex-grow: 1;
                font-size: 0.95rem;
                word-break: break-word;
            }

            .verification-badge {
                background: #d32f2f; /* Red */
                color: white;
                font-size: 0.7rem;
                padding: 3px 8px;
                border-radius: 12px;
                margin-left: 8px;
                display: inline-flex;
                align-items: center;
                font-weight: 500;
                text-transform: uppercase;
            }

            .user-actions {
                border-top: 1px solid #e0e0e0;
                padding-top: 25px;
                margin-top: 20px;
            }

            .btn {
                padding: 8px 20px;
                border-radius: 6px;
                font-size: 0.9rem;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s ease;
            }

            .btn-outline-primary {
                border: 1px solid #d32f2f; /* Red */
                color: #d32f2f; /* Red */
                background: transparent;
            }

            .btn-outline-primary:hover {
                background: #d32f2f; /* Red */
                color: white;
            }

            .btn-outline-secondary {
                border: 1px solid #757575; /* Medium gray */
                color: #757575; /* Medium gray */
                background: transparent;
            }

            .btn-outline-secondary:hover {
                background: #757575; /* Medium gray */
                color: white;
            }

            .btn-primary {
                background: #d32f2f; /* Red */
                color: white;
                border: 1px solid #d32f2f; /* Red */
            }

            .btn-primary:hover {
                background: #b71c1c; /* Darker red */
                border-color: #b71c1c; /* Darker red */
            }

            .mr-2 {
                margin-right: 0.5rem;
            }

            .placeholder-text {
                color: #9e9e9e; /* Light gray */
                font-style: italic;
            }

            a {
                color: #d32f2f; /* Red */
                text-decoration: none;
                font-weight: 500;
            }

            a:hover {
                text-decoration: underline;
                color: #b71c1c; /* Darker red */
            }


            @media (max-width: 768px) {
                .user-detail-label {
                    width: 100%;
                    margin-bottom: 5px;
                }
                
                .user-detail-value {
                    width: 100%;
                    padding-left: 15px;
                }
                
                .user-actions {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                }
                
                .mr-2 {
                    margin-right: 0;
                }
                
                .user-detail-item {
                    padding: 10px 12px;
                }
            }
        `;
        document.head.appendChild(style);
    } catch (error) {
        console.error('Error fetching user details:', error);
        
        // Fallback to basic user data from localStorage if API fails
        const localUserData = JSON.parse(localStorage.getItem('userData'));
        if (localUserData) {
            document.getElementById('user-details').innerHTML = `
                <div class="user-detail-item">
                    <div class="user-detail-label">Email</div>
                    <div class="user-detail-value">${localUserData.email}</div>
                </div>
                <div class="user-detail-item">
                    <div class="user-detail-label">Account Type</div>
                    <div class="user-detail-value">${localUserData.role || 'Standard'}</div>
                </div>
                <div class="alert alert-warning mt-2">
                    Couldn't fetch full details. Some information may be outdated.
                </div>
            `;
        } else {
            document.getElementById('user-details').innerHTML = `
                <div class="alert alert-danger">
                    Error loading user details. Please try again later.
                </div>
            `;
        }
    }
}

// Improved fetchCartData with proper cart items handling
async function fetchCartData() {
    try {
        const accessToken = localStorage.getItem('accessToken');
        const userData = JSON.parse(localStorage.getItem('userData'));
        
        if (!userData || !userData.id) {
            console.error('No user data available');
            return;
        }

        // const localIP = await getLocalIP();
        // if (!localIP) {
        //     throw new Error("Local IP not found.");
        // }

        const response = await fetch(`${API_BASE_URL}/cart/byuser/${userData.id}`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            
            if (errorData.name === 'TokenExpiredError' || 
                errorData.message?.includes('expired') || 
                response.status === 401) {
                logoutUser();
                return;
            }
            
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }

        const cartData = await response.json();
        renderCartItems(cartData);
        
        // Return the cart data for later use
        return cartData;
    } catch (error) {
        console.error("Error fetching cart data:", error);
        throw error; // Re-throw to handle in calling function
    }
}

// Improved send RFQ function
async function sendRFQ() {
    const sendButton = document.getElementById("sendRFQButton");
    if (!sendButton || sendButton.disabled) return;

    try {
        // Disable button immediately
        sendButton.disabled = true;
        
        // Show loader
        const { loader, style } = createLoader();
        document.body.appendChild(loader);
        document.head.appendChild(style);

        // Get cart items directly from data rather than DOM
        const cartData = await fetchCartData();
        if (!cartData || cartData.length === 0) {
            throw new Error('No items in cart to send');
        }

        const cartItems = cartData.map(item => ({
            id: item.id,
            quantity: item.quantity,
            Part: {
                partNumber: item.Part.partNumber
            },
            conditionId: item.conditionId ? parseInt(item.conditionId) : null
        }));

        const notes = document.getElementById('rfq-notes')?.value || '';
        const payload = {
            cartItems,
            notes
        };

        const accessToken = localStorage.getItem('accessToken');
        if (!accessToken) {
            throw new Error('No access token found');
        }

        const response = await fetch(`${API_BASE_URL}/cart/send-email-user`, {
            method: "POST",
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Request failed with status ${response.status}`);
        }

        const data = await response.json();
        console.log('RFQ sent successfully:', data);
        
        // Update UI for success
        updateLoaderForSuccess(loader);
        
        // Clear cart
        const cartItemsList = document.getElementById("cart-items");
        if (cartItemsList) cartItemsList.innerHTML = '';
        
        // Reset form
        const notesField = document.getElementById('rfq-notes');
        if (notesField) notesField.value = '';
        
    } catch (error) {
        console.error('Error sending RFQ:', error);
        updateLoaderForError(loader, error.message);
        sendButton.disabled = false;
    } finally {
        // Clean up after delay
        setTimeout(() => {
            if (loader?.parentNode) document.body.removeChild(loader);
            if (style?.parentNode) document.head.removeChild(style);
        }, 1500);
    }
}

// Helper functions for the RFQ process
function createLoader() {
  // Create loader styles
    const style = document.createElement('style');
    style.innerHTML = `
        .mail-loader-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.8);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 9999;
            flex-direction: column;
            color: white;
            font-family: Arial, sans-serif;
        }
        
        .mail-loader {
            width: 120px;
            height: 80px;
            position: relative;
            margin-bottom: 20px;
        }
        
        .envelope {
            position: absolute;
            width: 100%;
            height: 60px;
            background: #e74c3c;
            border-radius: 5px;
            bottom: 0;
            z-index: 2;
        }
        
        .envelope:before {
            content: '';
            position: absolute;
            top: 0;
            width: 0;
            height: 0;
            border-left: 60px solid transparent;
            border-right: 60px solid transparent;
            border-top: 30px solid #c0392b;
            transform-origin: top;
            transform: rotateX(0deg);
            z-index: 3;
            animation: close 2.5s ease-in-out infinite;
        }
        
        .letter {
            position: absolute;
            background: white;
            width: 90px;
            height: 50px;
            left: 15px;
            bottom: 5px;
            border-radius: 3px;
            z-index: 1;
            animation: move 2.5s ease-in-out infinite;
        }
        
        .letter:before {
            content: '';
            position: absolute;
            top: 0;
            left: 10px;
            width: 70px;
            height: 10px;
            background: rgba(0,0,0,0.1);
        }
        
        .letter:after {
            content: '';
            position: absolute;
            top: 15px;
            left: 10px;
            width: 30px;
            height: 5px;
            background: rgba(0,0,0,0.1);
        }
        
        @keyframes move {
            0%, 100% { transform: translateY(0); }
            20% { transform: translateY(-40px); }
            40% { transform: translateY(-40px); }
            60% { transform: translateY(-40px); }
        }
        
        @keyframes close {
            0%, 100% { transform: rotateX(0deg); }
            20%, 60% { transform: rotateX(180deg); }
        }
        
        .loader-text {
            margin-top: 20px;
            font-size: 18px;
            text-align: center;
        }
        
        .sending-progress {
            width: 200px;
            height: 4px;
            background: rgba(255,255,255,0.2);
            margin-top: 10px;
            border-radius: 2px;
            overflow: hidden;
        }
        
        .progress-bar {
            height: 100%;
            width: 0;
            background: #e74c3c;
            animation: progress 2.5s ease-in-out infinite;
        }
        
        @keyframes progress {
            0% { width: 0; }
            80% { width: 100%; }
            100% { width: 100%; }
        }
    `;
    document.head.appendChild(style);

    // Create loader container
    const loader = document.createElement('div');
    loader.className = 'mail-loader-overlay';

    // Create mail loader animation
    const mailLoader = document.createElement('div');
    mailLoader.className = 'mail-loader';
    mailLoader.innerHTML = `
        <div class="envelope"></div>
        <div class="letter"></div>
    `;

    // Create text element
    const loaderText = document.createElement('div');
    loaderText.className = 'loader-text';
    loaderText.textContent = 'Sending your request...';

    // Create progress bar
    const progressContainer = document.createElement('div');
    progressContainer.className = 'sending-progress';
    progressContainer.innerHTML = '<div class="progress-bar"></div>';

    // Assemble loader
    loader.appendChild(mailLoader);
    loader.appendChild(loaderText);
    loader.appendChild(progressContainer);
    document.body.appendChild(loader);

    return { loader, style };
}

function updateLoaderForSuccess(loader) {
    if (!loader) return;
    
    const mailLoader = loader.querySelector('.mail-loader');
    const progressContainer = loader.querySelector('.sending-progress');
    const loaderText = loader.querySelector('.loader-text');
    
    if (mailLoader) mailLoader.style.display = 'none';
    if (progressContainer) progressContainer.style.display = 'none';
    if (loaderText) loaderText.textContent = 'Request sent successfully!';
    
    const successIcon = document.createElement('div');
    successIcon.innerHTML = '✓';
    successIcon.style.cssText = `
        color: #2ecc71;
        font-size: 60px;
        font-weight: bold;
        margin: 20px 0;
    `;
    loader.insertBefore(successIcon, loaderText);

    setTimeout(() => {
        if (loader.parentNode) {
            document.body.removeChild(loader);
        }
        // Also remove any associated style element if needed
        const style = document.querySelector('style[data-loader-style]');
        if (style && style.parentNode) {
            document.head.removeChild(style);
        }
    }, 5000);
}

function updateLoaderForError(loader, errorMessage) {
    if (!loader) return;
    
    const mailLoader = loader.querySelector('.mail-loader');
    const progressContainer = loader.querySelector('.sending-progress');
    const loaderText = loader.querySelector('.loader-text');
    
    if (mailLoader) mailLoader.style.display = 'none';
    if (progressContainer) progressContainer.style.display = 'none';
    if (loaderText) loaderText.textContent = errorMessage || 'Failed to send request';
    
    const errorIcon = document.createElement('div');
    errorIcon.innerHTML = '✕';
    errorIcon.style.cssText = `
        color: #e74c3c;
        font-size: 60px;
        font-weight: bold;
        margin: 20px 0;
    `;
    loader.insertBefore(errorIcon, loaderText);

        setTimeout(() => {
        if (loader.parentNode) {
            document.body.removeChild(loader);
        }
        // Also remove any associated style element if needed
        const style = document.querySelector('style[data-loader-style]');
        if (style && style.parentNode) {
            document.head.removeChild(style);
        }
    }, 5000);
}

// Event listener setup
function setupEventListeners() {
    // Single event listener for send button
    const sendButton = document.getElementById("sendRFQButton");
    if (sendButton) {
        sendButton.addEventListener("click", function(event) {
            event.preventDefault();
            sendRFQ();
        });
    }

    // Other event listeners...
}

// Initialize everything
setupEventListeners();

function logoutUser() {
    // Clear user data from storage
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('userData');
    
    window.location.href = '/login.html';
    
    alert('Your session has expired. Please log in again.');
}

// function showLoader(loader, valueSpan) {
// if (valueSpan) valueSpan.style.visibility = 'hidden';
// if (loader) loader.style.display = 'inline';
// }

// function hideLoader(loader, valueSpan) {
// if (valueSpan) valueSpan.style.visibility = 'visible';
// if (loader) loader.style.display = 'none';
// }
                            
let isUpdating = false;

async function updateCartItem(id, quantity) {
    if (isUpdating) return; // Prevent multiple clicks
    
    isUpdating = true; // Disable button
    
    try {
        const accessToken = localStorage.getItem('accessToken')
        const response = await fetch(`${API_BASE_URL}/cart/${id}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${accessToken}`
            },
            body: JSON.stringify({ quantity })
        });

        const result = await response.json();
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            
            // Check for token expired error
            if (errorData.name === 'TokenExpiredError' || 
                errorData.message?.includes('expired') || 
                response.status === 401) {
                logoutUser();
                return; // Exit the function
            }
            
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }
        else if (response.ok) {
            fetchCartData(); // Refresh cart after update
        }
    } catch (error) {
        console.error('Error updating cart:', error);
    } finally {
        isUpdating = false; // Re-enable button
    }
}

async function removeCartItem(id) {
    try {  
        const accessToken = localStorage.getItem('accessToken')
        const response = await fetch(`${API_BASE_URL}/cart/${id}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${accessToken}`
            }
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            
            // Check for token expired error
            if (errorData.name === 'TokenExpiredError' || 
                errorData.message?.includes('expired') || 
                response.status === 401) {
                logoutUser();
                return; // Exit the function
            }
            
            throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
        }else if (response.ok) {
            fetchCartData(); // Refresh cart after delete
        }
        const result = await response.json();

    } catch (error) {
        console.error('Error removing cart item:', error);
    }
}

function renderCartItems(cartData) {
    const cartItemsContainer = document.getElementById('cart-items');
    cartItemsContainer.innerHTML = '';
    console.log(cartData);
    
    if (cartData.length === 0) {
        const emptyMessage = document.createElement('div');
        emptyMessage.className = 'empty-cart-message';
        emptyMessage.textContent = 'Your cart is empty';
        cartItemsContainer.appendChild(emptyMessage);
    } else {
        // Create title
        const title = document.createElement('h2');
        // title.textContent = 'YOUR ORDER';
        // cartItemsContainer.appendChild(title);

        // Create header row
        const header = document.createElement('div');
        header.className = 'cart-row cart-header';
        header.innerHTML = `
            <span class="part">Part</span>
            <span class="condition">Condition</span>
            <span class="quantity">Quantity</span>
            <span class="actions">Actions</span>
        `;
        cartItemsContainer.appendChild(header);
        console.log(cartData);
        
        // Create item rows
        cartData.forEach((item) => {
            const row = document.createElement('div');
            row.className = 'cart-row';
            row.innerHTML = `
                <span class="part">${item.Part.partNumber}</span>
                <span class="condition">${item.Condition?.condition || '-'}</span>
                <span class="quantity">
                    <button class="btn decrease" data-id="${item.id}">-</button>
                    <span class="value">${item.quantity}</span>
                    <button class="btn increase" data-id="${item.id}">+</button>
                </span>
                <span class="actions">
                    <button class="btn remove" data-id="${item.id}">x</button>
                </span>
            `;
            cartItemsContainer.appendChild(row);
        });

    }

    cartItemsContainer.addEventListener('click', async (e) => {
        const btn = e.target.closest('.btn');
        if (!btn) return;

        if (btn.dataset.loading === 'true') return;
        btn.dataset.loading = 'true';
        
        // Disable the button during operation
        btn.disabled = true;
        
        try {
            const id = btn.dataset.id;
            const row = btn.closest('.cart-row'); // Changed from 'li' to '.cart-row'
            const valueSpan = row.querySelector('.value');
            let newQuantity = parseInt(valueSpan.textContent);

            if (btn.classList.contains('increase')) {
                newQuantity += 1;
            } else if (btn.classList.contains('decrease')) {
                newQuantity = Math.max(1, newQuantity - 1);
            } else if (btn.classList.contains('remove')) {
                await removeCartItem(id);
                row.remove();
                return;
            }

            valueSpan.textContent = newQuantity;

            const accessToken = localStorage.getItem('accessToken')
            const response = await fetch(`${API_BASE_URL}/cart/${id}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${accessToken}`
                },
                body: JSON.stringify({ quantity: newQuantity })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
        } catch (error) {
            console.error('Error:', error);
            fetchCartData(); // Refresh data on error
        } finally {
            btn.disabled = false;
            btn.dataset.loading = 'false';
        }
    });

    document.querySelectorAll('.remove').forEach(button => {
        button.addEventListener('click', function (event) {
            event.preventDefault(); // ✅ Prevents redirection
            const id = this.getAttribute('data-id');
            removeCartItem(id);
        });
    });

    // Handle increase buttons
    document.querySelectorAll('.increase').forEach(button => {
        button.addEventListener('click', function(event) {
            event.preventDefault();
            const id = this.getAttribute('data-id');
            const quantityElement = this.parentElement.querySelector('.value');
            let quantity = parseInt(quantityElement.textContent);
            quantity += 1;
            updateCartItem(id, quantity);
        });
    });

    // Handle decrease buttons
    document.querySelectorAll('.decrease').forEach(button => {
        button.addEventListener('click', function(event) {
            event.preventDefault();
            const id = this.getAttribute('data-id');
            const quantityElement = this.parentElement.querySelector('.value');
            let quantity = parseInt(quantityElement.textContent);
            
            // Ensure quantity doesn't go below 1 (or 0 if you allow removing items this way)
            if (quantity > 1) {
                quantity -= 1;
                updateCartItem(id, quantity);
            } else {
                // Optionally remove the item if quantity reaches 0
                removeCartItem(id);
            }
        });
    });
}


document.addEventListener('DOMContentLoaded', fetchCartData);