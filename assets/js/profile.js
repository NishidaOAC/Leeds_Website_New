import { API_BASE_URL } from '/assets/js/apiConfig.js';

document.addEventListener('DOMContentLoaded', function() {
    const userDataString = localStorage.getItem('userData');
    const user = JSON.parse(userDataString);
    const userId = user?.id; 
    if (!userId) {
    document.getElementById('profileCard').innerHTML = `
        <div class="error-message">
        <p>No user ID found. Please log in.</p>
        </div>
    `;
    return;
    }        

    const accessToken = localStorage.getItem('accessToken');
    if (!accessToken) {
        throw new Error('No access token found');
    }
        
    // Call the backend API to get user data
    fetch(`${API_BASE_URL}/user/${userId}`, {
        headers: {
            'Authorization': `Bearer ${accessToken}`
        }
    })
    .then(async response => {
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
        return response.json();
    })
    .then(user => {
        if (user) {
            renderProfile(user);
        }
    })
    .catch(error => {
        console.error('Error fetching user data:', error);
        document.getElementById('profileCard').innerHTML = `
        <div class="error-message">
            <p>Error loading profile data. Please try again later.</p>
        </div>
        `;
    });
});

function renderProfile(user) {
    const profileCard = document.getElementById('profileCard');
    
    profileCard.innerHTML = `
        <div class="profile-header">
            <div class="avatar-container">
                <img src="${user.imageUrl || './assets/images/profile/no_user.png' }" alt="Profile Image" class="profile-avatar">
                ${user.isVerified ? '<span class="verification-badge"><i class="bi bi-patch-check-fill"></i></span>' : ''}
            </div>
            <div class="profile-titles">
                <h1>${user.user}</h1>
                <p class="designation">${user.username}</p>
                <div class="company-info">
                    <i class="bi bi-building"></i>
                    <span>${user.companyName || 'No company specified'}</span>
                </div>
            
                <button class="edit-button" id="editProfileBtn">
                    <i class="bi bi-pencil-square"></i>
                    Edit Profile
                </button>
            </div>
        </div>
    
        <div class="divider"></div>
    
        <div class="profile-sections">
            <section class="personal-section">
                <h2>
                    <i class="bi bi-person"></i>
                    Personal Information
                </h2>
                <div class="info-grid">
                    <div class="info-item">
                        <i class="bi bi-briefcase"></i>
                        <div>
                            <label>Designation</label>
                            <p>${user.designation}</p>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="bi bi-envelope"></i>
                        <div>
                            <label>Email</label>
                            <p>${user.email}</p>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="bi bi-telephone"></i>
                        <div>
                            <label>Phone</label>
                            <p>${user.phoneNumber || 'Not provided'}</p>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="bi bi-person-badge"></i>
                        <div>
                            <label>Role</label>
                            <p class="role-tag">${user.role}</p>
                        </div>
                    </div>
                </div>
            </section>
        
            <div class="divider"></div>
        
            <section class="professional-section">
                <h2>
                    <i class="bi bi-briefcase"></i>
                    Professional Information
                </h2>
                <div class="info-grid">
                    <div class="info-item">
                        <i class="bi bi-building"></i>
                        <div>
                            <label>Company</label>
                            <p>${user.companyName || 'Not provided'}</p>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="bi bi-geo-alt"></i>
                        <div>
                            <label>Address</label>
                            <p>${user.companyAddress || 'Not provided'}</p>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="bi bi-telephone-fill"></i>
                        <div>
                            <label>Company Phone</label>
                            <p>${user.companyPhone || 'Not provided'}</p>
                        </div>
                    </div>
                    <div class="info-item">
                        <i class="bi bi-globe"></i>
                        <div>
                            <label>Website</label>
                            <p>
                                ${user.website ? `<a href="${user.website}" target="_blank" class="website-link">${user.website}</a>` : 'Not provided'}
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    `;

    // Add event listener to the edit button
    document.getElementById('editProfileBtn').addEventListener('click', () => {
        enableEditMode(user);
    });
}

function logoutUser() {
    // Clear user data from storage
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('userData');
    
    window.location.href = '/login.html';
    
    alert('Your session has expired. Please log in again.');
}

function enableEditMode(user) {
    const profileCard = document.getElementById('profileCard');
    
    profileCard.innerHTML = `
        <div class="profile-header">
            <div class="avatar-container">
                <img src="${user.imageUrl || './assets/images/profile/no_user.png'}" alt="Profile Image" class="profile-avatar">
                ${user.isVerified ? '<span class="verification-badge"><i class="bi bi-patch-check-fill"></i></span>' : ''}
                <button class="avatar-upload-btn">
                    <i class="bi bi-camera"></i>
                </button>
            </div>
            <div class="profile-titles">
                <div class="form-group">
                    <label>Username</label>
                    <input type="text" id="username" value="${user.username}" class="form-control">
                </div>
                <div class="form-group">
                    <label>Designation</label>
                    <input type="text" id="designation" value="${user.designation || ''}" class="form-control">
                </div>
                <div class="form-group">
                    <label>Company</label>
                    <input type="text" id="companyName" value="${user.companyName || ''}" class="form-control">
                </div>
            </div>
        </div>
    
        <div class="divider"></div>
    
        <div class="profile-sections">
            <section class="personal-section">
                <h2>
                    <i class="bi bi-person"></i>
                    Personal Information
                </h2>
                <div class="info-grid">
                    <div class="form-group">
                        <label>Email</label>
                        <input type="email" id="email" value="${user.email}" class="form-control" disabled>
                    </div>
                    <div class="form-group">
                        <label>Phone</label>
                        <input type="tel" id="phoneNumber" value="${user.phoneNumber || ''}" class="form-control">
                    </div>
                </div>
            </section>
        
            <div class="divider"></div>
        
            <section class="professional-section">
                <h2>
                    <i class="bi bi-briefcase"></i>
                    Professional Information
                </h2>
                <div class="info-grid">
                    <div class="form-group">
                        <label>Company Address</label>
                        <input type="text" id="companyAddress" value="${user.companyAddress || ''}" class="form-control">
                    </div>
                    <div class="form-group">
                        <label>Company Phone</label>
                        <input type="tel" id="companyPhone" value="${user.companyPhone || ''}" class="form-control">
                    </div>
                    <div class="form-group">
                        <label>Website</label>
                        <input type="url" id="website" value="${user.website || ''}" class="form-control">
                    </div>
                </div>
            </section>
            
            <div class="form-actions">
                <button id="saveChangesBtn" class="save-button">
                    <i class="bi bi-check-circle"></i>
                    Save Changes
                </button>
                <button id="cancelEditBtn" class="cancel-button">
                    <i class="bi bi-x-circle"></i>
                    Cancel
                </button>
            </div>
        </div>
    `;

    // Add event listeners for save and cancel
    document.getElementById('saveChangesBtn').addEventListener('click', () => saveProfileChanges(user.id));
    document.getElementById('cancelEditBtn').addEventListener('click', () => renderProfile(user));
}

async function saveProfileChanges(userId) {
    const accessToken = localStorage.getItem('accessToken');
    const updatedData = {
        username: document.getElementById('username').value,
        designation: document.getElementById('designation').value,
        companyName: document.getElementById('companyName').value,
        phoneNumber: document.getElementById('phoneNumber').value,
        companyAddress: document.getElementById('companyAddress').value,
        companyPhone: document.getElementById('companyPhone').value,
        website: document.getElementById('website').value
    };
    try {
        const response = await fetch(`${API_BASE_URL}/user/updatecustomer/${userId}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(updatedData)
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

        const updatedUser = await response.json();
        renderProfile(updatedUser.updated);
    } catch (error) {
        alert('Failed to update profile. Please try again.');
    }
}
