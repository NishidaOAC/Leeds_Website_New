import { API_BASE_URL } from '/assets/js/apiConfig.js';

document.addEventListener('DOMContentLoaded', function () {
    const userData = localStorage.getItem('userData');
    const loginText = document.getElementById('loginText');
    const logoutItem = document.getElementById('logoutItem');
    const cartItem = document.getElementById('cartItem');
    const userLink = document.getElementById('userLink');
    const user = userData ? JSON.parse(userData) : null;

    if (userData) {
        // Show logout item
        if (logoutItem) {
            logoutItem.style.display = 'inline-block';
            cartItem.style.display = 'inline-block';
        }

        // Change login text and navigation link
        if (loginText) {
            loginText.textContent = user.username || 'User';
        }
        if (userLink) {
            userLink.setAttribute('href', 'profile.html');
        }
    } else {
        // Hide logout item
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

function logout() {
    localStorage.removeItem('userData');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    window.location.href = 'login.html';
}

document.addEventListener('DOMContentLoaded', function() {
    // Search form handler
    document.querySelector('.wptb-search-form')?.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const partNumber = this.elements.part_number.value.trim();
        const quantity = this.elements.quantity.value;
        saveSearchToServer(partNumber, quantity);
        
        try {
            // Show loading state
            showResultsModal(`
                <div class="text-center py-4">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">Loading...</span>
                    </div>
                    <p class="mt-2">Searching parts...</p>
                </div>
            `);
            
            const url = new URL(`${API_BASE_URL}/part/search/bynumberandqty`);
            url.searchParams.append('partNumber', partNumber);
            if (quantity) url.searchParams.append('minQuantity', quantity);
            
            const accessToken = localStorage.getItem('accessToken');
            const response = await fetch(url.toString(), {
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${accessToken}`,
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
            
            const data = await response.json();
            displayResultsInModal(data);
        } catch (error) {
            console.error('Search failed:', error);
            showResultsModal(`
                <div class="alert alert-danger m-0">
                    <h5 class="alert-heading">Search Error</h5>
                    <p>${error.message}</p>
                    <button class="btn btn-sm btn-outline-danger" data-bs-dismiss="modal">Close</button>
                </div>
            `);
        }
    });

    async function saveSearchToServer(partNumber, quantity) {
        const accessToken = localStorage.getItem('accessToken');
        console.log(accessToken);
        
        try {
            await fetch(`${API_BASE_URL}/search/log`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${accessToken}`,
                },
                body: JSON.stringify({ partNumber, quantity }),
            });
        } catch (err) {
            console.warn('Failed to log search to server:', err);
        }
    }

});


let currentPage = 1;
const pageSize = 12;
let totalItems = 0;
document.addEventListener('DOMContentLoaded', function () {
    let allProducts = [];
    fetchCategories();
    fetchProducts();
    document.querySelector('.first-page').addEventListener('click', goToFirstPage);
    document.querySelector('.prev-page').addEventListener('click', goToPrevPage);
    document.querySelector('.next-page').addEventListener('click', goToNextPage);
    document.querySelector('.last-page').addEventListener('click', goToLastPage);
    document.getElementById('pageSize').addEventListener('change', function() {
        changePageSize(this.value);
    });
    async function fetchCategories() {
        try {
            const accessToken = generateTempToken()
            const response = await fetch(`${API_BASE_URL}/category`, {
                headers: {
                    'Authorization': `Bearer ${accessToken}`
                }
            });
            console.log(response);
            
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
            const categories = await response.json();
            console.log(categories);
            
            createFilterButtons(categories);
        } catch (error) {
            console.error('Error fetching categories:', error);
        }
    }

    // Function to create filter buttons
    function createFilterButtons(categories) {
        const buttonGroup = document.getElementById('filters-button-group');
        buttonGroup.innerHTML = ''; // Clear existing buttons
        buttonGroup.style.backgroundColor = '#110E10    '
        // "All" button
        const allButton = document.createElement('button');
        allButton.className = 'button is-checked';
        allButton.setAttribute('data-filter', 'all');
        allButton.textContent = 'All';
        buttonGroup.appendChild(allButton);

        // Create buttons for each category
        categories.forEach(category => {
            const button = document.createElement('button');
            button.className = 'button';
            button.setAttribute('data-filter', category.id); // Use categoryId for filtering
            button.textContent = category.category;
            buttonGroup.appendChild(button);
        });

        // Add event listener to filter products on button click
        buttonGroup.addEventListener('click', function (event) {
            if (event.target.tagName === 'BUTTON') {
                const filterValue = event.target.getAttribute('data-filter');

                // Remove 'is-checked' class from all buttons
                document.querySelectorAll('#filters-button-group .button').forEach(button => {
                    button.classList.remove('is-checked');
                });

                // Add 'is-checked' class to the clicked button
                event.target.classList.add('is-checked');

                filterProducts(filterValue);
            }
        });
    }

    // Function to fetch products and store them in allProducts
    async function fetchProducts() {
        const productList = document.getElementById('product-list');
        const loader = document.getElementById('loader');
        const paginationContainer = document.querySelector('.pagination-container');
        function showLoader() {
        console.log('Showing loader'); // Debugging
        loader.style.display = 'flex';
        // Small timeout ensures display change happens before opacity transition
        setTimeout(() => {
            loader.classList.add('active');
        }, 10);
        }

        function hideLoader() {
        console.log('Hiding loader'); // Debugging
        loader.classList.remove('active');
        // Wait for opacity transition before hiding completely
        setTimeout(() => {
            loader.style.display = 'none';
        }, 300); // Should match CSS transition duration
        }
        try {
            showLoader();
            const page = Math.max(1, currentPage);
            const accessToken = generateTempToken()
            if (!accessToken) {
                throw new Error('No access token found');
            }
            
            const response = await fetch(`${API_BASE_URL}/part?page=${page}&pageSize=${pageSize}`, {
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
            const products = await response.json();
            totalItems = products.count;
            allProducts = products.items; // Store all products
            renderProducts(allProducts); // Display all initially
            renderPagination(currentPage, pageSize);
        } catch (error) {
            console.error('Error fetching products:', error);
            alert(`Error fetching products: ${error.message}`);
        } finally {
            hideLoader();
        }
    }

    function logoutUser() {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('userData');
        
        window.location.href = '/login.html';
        
        alert('Your session has expired. Please log in again.');
    }

    // Function to render products
    function renderProducts(products) {
        console.log(products);
        
        const productList = document.getElementById('product-list');
        productList.innerHTML = ''; // Clear existing content

        // Create modal HTML (hidden by default)
        const modalHTML = `
            <div id="conditionsModal" class="modal" style="display: none;">
                <div class="modal-content">
                    <span class="close-modal">&times;</span>
                    <h3 class="modal-title">Available Conditions</h3>
                    <div id="modalConditionsList" class="conditions-list"></div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);

        products.forEach((product) => {
            const productHTML = `
                <div class="grid-item gear product-container" data-product-id="${product.id}">
                    <div class="product_thumb">
                        ${
                            product.PartConditions && product.PartConditions.length > 0 &&
                            product.PartConditions.every(pc => pc.quantity === 0)
                                ? '<span class="badge-outofstock">Out Of Stock</span>'
                                : product.onSale ? '<span class="badge-sale">Sale</span>' : ''
                        }

                        <div class="product_imagebox">
                            <img class="primary_img" src="${product.imageUrl || 'path/to/default-image.jpg'}" alt="${product.partName}">


                            <div class="cart_button">
                                <a href="#" class="btn add-to-cart" data-product-id="${product.id}">TO CART</a>
                                <a href="#" class="btn rfq-button" data-product-id="${product.id}">RFQ</a>
                            </div>
                        </div>
                        <h2 class="product_item_name">
                            <a href="shop-product.html" class="red-link">${product.partNumber}</a>
                        </h2>
                    </div>
                </div>
            `;
            productList.innerHTML += productHTML;
        });

        // Add click event listeners to each product
        document.querySelectorAll('.product-container').forEach(container => {
            container.addEventListener('click', function(e) {
                // Don't open modal if clicking on add to cart button
                if (e.target.closest('.add-to-cart')) {
                    return;
                }

                if (e.target.closest('.rfq-button')) {
                    return;
                }

                const productId = this.getAttribute('data-product-id');
                const product = products.find(p => p.id == productId);
                
                if (product) {
                    showConditionsModal(product);
                }
            });
        });

        // Close modal when clicking X
        document.querySelector('.close-modal').addEventListener('click', () => {
            document.getElementById('conditionsModal').style.display = 'none';
        });

        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target === document.getElementById('conditionsModal')) {
                document.getElementById('conditionsModal').style.display = 'none';
            }
        });

        function showConditionsModal(product) {
            const modal = document.getElementById('conditionsModal');
            const conditionsList = document.getElementById('modalConditionsList');
            
            // Set modal title with product info
            document.querySelector('.modal-title').textContent = `Available Conditions for ${product.partNumber}`;
            
            // Generate conditions HTML
            if (product.PartConditions && product.PartConditions.length > 0) {
                conditionsList.innerHTML = product.PartConditions.map(condition => `
                    <div class="condition-item">
                        <div class="condition-info">
                            <span class="condition-name">${condition.Condition.condition}</span>
                            <span class="condition-quantity">${condition.quantity} in stock</span>
                        </div>
                        <div class="condition-actions">
                            <button class="btn rfq-button" 
                                data-product-id="${product.id}"
                                data-condition-id="${condition.Condition.id}"
                                data-condition="${condition.Condition.condition}"
                                data-quantity="${condition.quantity}">
                                RFQ
                            </button>
                            <button class="btn add-to-cart" 
                                data-product-id="${product.id}"
                                data-condition-id="${condition.Condition.id}"
                                data-condition="${condition.Condition.condition}"
                                data-quantity="${condition.quantity}">
                                To Cart
                            </button>
                        </div>
                    </div>
                `).join('');

                // Attach event listeners after rendering
                // conditionsList.querySelectorAll('.rfq-button').forEach(button => {
                //     button.addEventListener('click', (event) => {
                //         handleRFQ(event.currentTarget);
                //         modal.style.display = 'none'; // Close modal after action
                //     });
                // });

                // conditionsList.querySelectorAll('.add-to-cart').forEach(button => {
                //     button.addEventListener('click', (event) => {
                //         handleAddToCart(event.currentTarget);
                //         modal.style.display = 'none'; // Close modal after action
                //     });
                // });
                conditionsList.querySelectorAll('.rfq-button').forEach(button => {
                    button.addEventListener('click', (event) => {
                        checkAuthAndExecute(handleRFQ, event.currentTarget);
                    });
                });

                conditionsList.querySelectorAll('.add-to-cart').forEach(button => {
                    button.addEventListener('click', (event) => {
                        checkAuthAndExecute(handleAddToCart, event.currentTarget);
                    });
                });
            } else {
                conditionsList.innerHTML = '<div class="no-conditions">No condition information available</div>';
            }

            // Show the modal
            modal.style.display = 'block';
        }
    }
    // Function to filter products
    function filterProducts(categoryId) {
        if (categoryId === 'all') {
            renderProducts(allProducts); // Show all products
        } else {
            const filteredProducts = allProducts.filter(product => product.categoryId == categoryId);
            renderProducts(filteredProducts);
        }
    }

    // Event delegation for "Add to Cart" buttons
    document.getElementById('product-list').addEventListener('click', function (event) {
        const rfqButton = event.target.closest('.rfq-button');
        const addToCartButton = event.target.closest('.add-to-cart');
        if (addToCartButton) {
            event.preventDefault();
            checkAuthAndExecute(handleAddToCart, addToCartButton);
            handleAddToCart(addToCartButton);
        } else if (rfqButton) {
            event.preventDefault();
            checkAuthAndExecute(handleRFQ, rfqButton);
            handleRFQ(rfqButton);
        }
    });

    function checkAuthAndExecute(callback, element) {
        if (!localStorage.getItem('userData')) {
            window.location.href = 'login.html';
            return;
        }
        callback(element);
        modal.style.display = 'none';
    }

    async function handleRFQ(button) {
        // const productElement = button.closest('.grid-item');
        // if (!productElement) {
        //     console.error('Product element not found');
        //     return;
        // }

        const productId = button.getAttribute('data-product-id');
        const conditionId = button.getAttribute('data-condition-id');
        const productQuantity = 1;

        const product = {
            partId: productId,
            quantity: productQuantity,
            ...(conditionId && { conditionId })
        };

        try {
            showMailLoader(); // Show loader before request

            const accessToken = localStorage.getItem('accessToken');
            const response = await fetch(`${API_BASE_URL}/cart/directrefq`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${accessToken}`
                },
                body: JSON.stringify(product),
            });
            console.log(response);
            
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

            const result = await response.json();

            hideMailLoader(true);
        } catch (error) {
            console.error('Error adding product to cart:', error);
            hideMailLoader(false); // Show error
            alert('Failed to add product to cart. Please try again.');
        }
    }


    function showMailLoader(message = 'Sending your request...') {
        const style = document.createElement('style');
        style.id = 'mail-loader-style';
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

        const loader = document.createElement('div');
        loader.className = 'mail-loader-overlay';
        loader.id = 'mail-loader';

        const mailLoader = document.createElement('div');
        mailLoader.className = 'mail-loader';
        mailLoader.innerHTML = `
            <div class="envelope"></div>
            <div class="letter"></div>
        `;

        const loaderText = document.createElement('div');
        loaderText.className = 'loader-text';
        loaderText.textContent = message;

        const progressContainer = document.createElement('div');
        progressContainer.className = 'sending-progress';
        progressContainer.innerHTML = '<div class="progress-bar"></div>';

        loader.appendChild(mailLoader);
        loader.appendChild(loaderText);
        loader.appendChild(progressContainer);

        document.body.appendChild(loader);
    }

    function hideMailLoader(success = true) {
        const loader = document.getElementById('mail-loader');
        const loaderText = loader.querySelector('.loader-text');
        const mailLoader = loader.querySelector('.mail-loader');
        const progressContainer = loader.querySelector('.sending-progress');

        loaderText.textContent = success ? 'Request sent successfully!' : 'Failed to send request';
        mailLoader.style.display = 'none';
        progressContainer.style.display = 'none';

        const icon = document.createElement('div');
        icon.innerHTML = success ? '✓' : '✕';
        icon.style.color = success ? '#2ecc71' : '#e74c3c';
        icon.style.fontSize = '60px';
        icon.style.fontWeight = 'bold';
        icon.style.margin = '20px 0';
        loader.insertBefore(icon, loaderText);

        setTimeout(() => {
            loader?.remove();
            document.getElementById('mail-loader-style')?.remove();
        }, 1500);
    }


    // Function to handle "Add to Cart" logic
    async function handleAddToCart(button) {
        // Get product details from the clicked button's parent element
        // const productElement = button.closest('.grid-item');
        // if (!productElement) {
        //     console.error('Product element not found');
        //     return;
        // }

        const productId = button.getAttribute('data-product-id');
        const conditionId = button.getAttribute('data-condition-id');
        const productQuantity = 1;

        const product = {
            partId: productId,
            quantity: productQuantity,
            ...(conditionId && { conditionId })
        };
        console.log(product);
        
        try {
            // Step 1: Fetch the local IP from the backend
            // const ipResponse = await fetch(`${API_BASE_URL}/get-ip`);
            // if (!ipResponse.ok) {
            //     throw new Error('Failed to fetch local IP');
            // }
            // const ipData = await ipResponse.json();
            // const systemIP = ipData.localIp;
            // Step 2: Add local IP to the product object
            const updatedProduct = { ...product };

            // Step 3: Send a POST request to add the product to the cart
            const accessToken = localStorage.getItem('accessToken')
            const response = await fetch(`${API_BASE_URL}/cart/byuser`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${accessToken}`
                },
                body: JSON.stringify(updatedProduct),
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

            const result = await response.json();
            // Redirect to cart.html
            window.location.href = 'cart.html';
        } catch (error) {
            console.error('Error adding product to cart:', error);
            alert('Failed to add product to cart. Please try again.');
        }

    }
    

    function generateTempToken(userId) {
        const header = { alg: 'HS256', typ: 'JWT' };
        const payload = {
            id: userId,
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + (60 * 5) // Expires in 5 minutes
        };
        
        // WARNING: This is insecure for production - only for testing!
        const secret = "EMe4yDjktWnBmzDkagQmtsQ"; // Must match your server's secret
        
        const sHeader = JSON.stringify(header);
        const sPayload = JSON.stringify(payload);
        const token = KJUR.jws.JWS.sign("HS256", sHeader, sPayload, secret);
        return token;
    }
    
function addPageNumber(pageNumber, currentPage) {
    const pageNumbersContainer = document.querySelector('.page-numbers');
    const pageElement = document.createElement('button');
    pageElement.className = 'page-number';
    pageElement.textContent = pageNumber;
    if (pageNumber === currentPage) {
        pageElement.classList.add('active');
    }
    
    pageElement.onclick = () => goToPage(pageNumber);
    pageNumbersContainer.appendChild(pageElement);
}

function goToPage(page) {
    currentPage = page;
    fetchProducts();
}

function goToFirstPage() {
    goToPage(1);
}

function goToPrevPage() {
    goToPage(currentPage - 1);
}

function goToNextPage() {
    goToPage(currentPage + 1);
}

function goToLastPage() {
    const totalPages = Math.ceil(totalItems / pageSize);
    goToPage(totalPages);
}

function changePageSize(newSize) {
    pageSize = parseInt(newSize);
    currentPage = 1; // Reset to first page when changing page size
    fetchProducts();
}
function renderPagination(currentPage, pageSize) {
    const totalPages = Math.ceil(totalItems / pageSize);
    const pageNumbersContainer = document.querySelector('.page-numbers');
    pageNumbersContainer.innerHTML = '';

    // Always show first page
    addPageNumber(1, currentPage);

    // Show ellipsis if needed after first page
    if (currentPage > 3) {
        const ellipsis = document.createElement('span');
        ellipsis.textContent = '...';
        pageNumbersContainer.appendChild(ellipsis);
    }

    // Show pages around current page
    const startPage = Math.max(2, currentPage - 1);
    const endPage = Math.min(totalPages - 1, currentPage + 1);
    
    for (let i = startPage; i <= endPage; i++) {
        addPageNumber(i, currentPage);
    }

    // Show ellipsis if needed before last page
    if (currentPage < totalPages - 2) {
        const ellipsis = document.createElement('span');
        ellipsis.textContent = '...';
        pageNumbersContainer.appendChild(ellipsis);
    }

    // Always show last page if different from first
    if (totalPages > 1) {
        addPageNumber(totalPages, currentPage);
    }

    // Update button states
    document.querySelector('.first-page').disabled = currentPage === 1;
    document.querySelector('.prev-page').disabled = currentPage === 1;
    document.querySelector('.next-page').disabled = currentPage === totalPages;
    document.querySelector('.last-page').disabled = currentPage === totalPages;
    
    // Set selected page size
    document.getElementById('pageSize').value = pageSize;
}
})


// Modal display function
function showResultsModal(content) {
    // Remove existing modal
    const oldModal = document.getElementById('searchResultsModal');
    if (oldModal) {
        const oldInstance = bootstrap.Modal.getInstance(oldModal);
        if (oldInstance) oldInstance.dispose();
        oldModal.remove();
    }

    // Create new modal
    const modalEl = document.createElement('div');
    modalEl.id = 'searchResultsModal';
    modalEl.className = 'modal fade';
    modalEl.setAttribute('tabindex', '-1');
    modalEl.setAttribute('aria-hidden', 'true');
    modalEl.innerHTML = `
    <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content">
            <div class="modal-header bg-danger text-white">
                <h5 class="modal-title">Search Results</h5>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>

            <div class="modal-body">${content}</div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
            </div>
        </div>
    </div>
    `;
    
    document.body.appendChild(modalEl);
    
    // Initialize and show modal
    const modal = new bootstrap.Modal(modalEl, {
        backdrop: true,
        keyboard: true
    });
    modal.show();
    
    return modal;
}

// Results display function
function displayResultsInModal(parts) {
    if (!parts || parts.length === 0) {
        showResultsModal(`
            <div class="text-center py-4">
                <i class="bi bi-search text-muted" style="font-size: 3rem;"></i>
                <h4 class="mt-3">No parts found</h4>
                <p>No parts match your search criteria.</p>
            </div>
        `);
        return;
    }
    
    let html = `<div class="parts-list">`;
    
        parts.forEach(part => {
            // First, calculate total quantity and conditions count
            const totalQuantity = part.PartConditions?.reduce((sum, cond) => sum + (cond.quantity || 0), 0) || 0;
            const conditionsCount = part.PartConditions?.length || 0;
            // Then for each condition, create a "part" display
            part.PartConditions?.forEach(condition => {
                html += `
                    <div class="card mb-3 part-card border-danger shadow-sm" onclick="showConditionDetail(${JSON.stringify({
                        ...part,
                        condition: condition
                    }).replace(/"/g, '&quot;')})">
                        <div class="card-body bg-white text-dark">
                            <div class="row gx-3 align-items-center">
                                <div class="col-md-2">
                                    ${part.imageUrl ? `
                                        <img src="${part.imageUrl}" alt="${part.partNumber}" 
                                            class="img-fluid rounded border border-secondary" style="max-height: 80px; object-fit: contain;">
                                    ` : `
                                        <div class="bg-light d-flex align-items-center justify-content-center rounded border border-secondary" style="height: 80px;">
                                            <i class="bi bi-box-seam text-muted" style="font-size: 2rem;"></i>
                                        </div>
                                    `}
                                </div>
                                <div class="col-md-6">
                                    ${part.partNumber ? `
                                        <h6 class="card-title mb-1 text-danger fw-bold">${part.partNumber}</h6>
                                    ` : ''}
                                    <p class="text-muted mb-2 small">
                                        <span class="condition-badge ms-2 badge bg-secondary">${condition.Condition.condition}</span>
                                    </p>
                                    ${part.description ? `
                                        <p class="card-text small text-gray-600 mb-0">${part.description}</p>
                                    ` : ''}
                                </div>
                                <div class="col-md-4 text-end">
                                    <span class="badge availability-badge bg-${condition.quantity > 0 ? 'danger' : 'secondary'}">
                                        <i class="bi bi-box-seam me-1"></i> ${condition.quantity} available
                                    </span>
                                    ${part.categoryId ? `
                                        <div class="category-badge mt-2">
                                            <span class="badge bg-light text-dark border">${part.Category.category}</span>
                                        </div>
                                    ` : ''}
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });
        });

    
    html += `</div>`;
    showResultsModal(html);
}


