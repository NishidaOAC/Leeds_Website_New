import { API_BASE_URL } from '/assets/js/apiConfig.js';

async function fetchAndDisplayOrders() {
    const ordersContainer = document.getElementById('ordersContainer');
    
    // Check if container exists first
    if (!ordersContainer) {
        console.error('Orders container element not found');
        return;
    }

    try {
        // Show loading state
        ordersContainer.innerHTML = `
            <div class="loading-state">
                <div class="spinner"></div>
                <p>Loading your orders...</p>
            </div>
        `;

        const accessToken = localStorage.getItem('accessToken');
        const userData = JSON.parse(localStorage.getItem('userData'));
        
        if (!userData?.id) {
            throw new Error('User data not found');
        }

        const response = await fetch(`${API_BASE_URL}/cart/find/rfqs/${userData.id}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${accessToken}`
            }
        });
        
        if (!response.ok) {
            throw new Error(`Failed to fetch orders: ${response.status}`);
        }
        
        const orders = await response.json();
        
        if (orders.length === 0) {
            ordersContainer.innerHTML = `
                <div class="empty-orders">
                    <h3>You haven't placed any orders yet</h3>
                    <p>When you place an order, it will appear here</p>
                    <a href="/products" class="btn-shop">Start Shopping</a>
                </div>
            `;
            return;
        }
        
        // Clear container before adding new content
        ordersContainer.innerHTML = '';
        
        // Generate HTML for each order
        orders.forEach(order => {
            const orderDate = new Date(order.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
            
            // let statusClass = '';
            // let statusText = 'Pending';
            
            // if (order.status === 'cancelled') {
            //     statusClass = 'status-cancelled';
            //     statusText = 'Cancelled';
            // } else if (order.status === 'completed') {
            //     statusClass = 'status-delivered';
            //     statusText = 'Completed';
            // } else if (order.status === 'shipped') {
            //     statusClass = 'status-shipped';
            //     statusText = 'Shipped';
            // }
            
            let productsHtml = '';
            if (order.Part) {
                const part = order.Part;
                const updatedAt = order.updatedAt ? 
                    new Date(order.updatedAt).toLocaleString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    }) : '';
                
                productsHtml += `
                    <div class="order-item" style="display: flex; gap: 10px; align-items: center;">
                        <div class="part-image" style="width: 50px; height: 50px;">
                            <img src="${part.imageUrl || '/images/default-part.png'}" alt="${part.partNumber}">
                        </div>
                        
                        <div class="part-details">
                            <h3 class="part-number">${part.partNumber}</h3>
                            <p class="part-description">${part.description || 'No description available'}</p>
                            
                            <div class="part-quantity-price">
                                <span class="quantity">Quantity: ${order.quantity}</span>
                                ${updatedAt ? `<span class="sent-date">Sent: ${updatedAt}</span>` : ''}
                            </div>
                        </div>
                    </div>
                `;
            }
            
            const orderCard = document.createElement('div');
            orderCard.className = 'order-card';
            orderCard.innerHTML = `
                <div class="order-header">
                    <div>
                        <span class="order-id">RFQ #${order.id}</span>
                        <span class="order-date"> - Placed on ${orderDate}</span>
                    </div>
                </div>
                ${productsHtml}
            `;
            
            ordersContainer.appendChild(orderCard);
        });
        
    } catch (error) {
        console.error('Error loading orders:', error);
        if (ordersContainer) {
            ordersContainer.innerHTML = `
                <div class="error-message">
                    <p>${error.message || 'Failed to load orders. Please try again later.'}</p>
                    <button onclick="fetchAndDisplayOrders()" class="btn-retry">Retry</button>
                </div>
            `;
        }
    }
}

// Wait for DOM to be fully loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fetchAndDisplayOrders);
} else {
    fetchAndDisplayOrders();
}