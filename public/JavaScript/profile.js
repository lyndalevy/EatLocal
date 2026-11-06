/* 
======================================
PROFILE PAGE JAVASCRIPT
======================================
Handles:
- Loading user's favorited restaurants
- Filtering favorited restaurants
- Unfavoriting functionality
- Logout
====================================== 
*/

// State management
let allFavoriteRestaurants = [];
let currentFilters = {
    location: [],
    type: [],
    price: [],
    time: []
};

// Initialize profile page when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeProfilePage();
});

/* ==================== INITIALIZATION ==================== */
async function initializeProfilePage() {
    try {
        // Require authentication to view this page
        const user = await requireAuth();

        displayUserInfo(user);
        setupFilterButtons();
        setupClearFilters();
        setupRefreshButton();
        setupLogoutButton();
        loadFavoriteRestaurants(user.uid);
    } catch (error) {
        console.error('Authentication required');
        // User will be redirected by requireAuth()
    }
}

/* ==================== USER INFO DISPLAY ==================== */
function displayUserInfo(user) {
    const userInfo = document.getElementById('userInfo');

    if (userInfo) {
        userInfo.innerHTML = `
            <p>Logged in as: <strong>${user.email}</strong></p>
        `;
    }
}


/* ==================== FILTER SETUP ==================== */
function setupFilterButtons() {
    const filterButtons = document.querySelectorAll('.filter-btn');

    filterButtons.forEach(button => {
        button.addEventListener('click', function() {
            const filterType = this.dataset.filter;
            const filterValue = this.dataset.value;

            if (filterValue === 'all') {
                // Clicking "All" clears all filters for this type
                currentFilters[filterType] = [];

                // Remove active from all buttons in this group
                const siblings = this.parentElement.querySelectorAll('.filter-btn');
                siblings.forEach(sibling => sibling.classList.remove('active'));

                // Add active to "All"
                this.classList.add('active');
            } else {
                // Toggle this specific filter
                const index = currentFilters[filterType].indexOf(filterValue);

                if (index > -1) {
                    // Remove filter
                    currentFilters[filterType].splice(index, 1);
                    this.classList.remove('active');
                } else {
                    // Add filter
                    currentFilters[filterType].push(filterValue);
                    this.classList.add('active');
                }

                // Remove "All" button active state if any specific filter is selected
                const allButton = this.parentElement.querySelector('.filter-btn[data-value="all"]');
                if (currentFilters[filterType].length > 0) {
                    if (allButton) allButton.classList.remove('active');
                } else {
                    // If no filters selected, activate "All"
                    if (allButton) allButton.classList.add('active');
                }
            }

            // Update filters and re-render
            filterAndDisplayRestaurants();
        });
    });

    // Set initial active state for "All" buttons
    filterButtons.forEach(button => {
        if (button.dataset.value === 'all') {
            button.classList.add('active');
        }
    });
}

function setupClearFilters() {
    const clearButton = document.getElementById('clearFilters');

    if (clearButton) {
        clearButton.addEventListener('click', function() {
            // Reset all filters to empty arrays
            currentFilters = {
                location: [],
                type: [],
                price: [],
                time: []
            };

            // Reset button states
            const filterButtons = document.querySelectorAll('.filter-btn');
            filterButtons.forEach(button => {
                button.classList.remove('active');
                if (button.dataset.value === 'all') {
                    button.classList.add('active');
                }
            });

            // Re-render restaurants
            filterAndDisplayRestaurants();
        });
    }
}

function setupRefreshButton() {
    const refreshButton = document.getElementById('refreshBtn');

    if (refreshButton) {
        refreshButton.addEventListener('click', function() {
            // Reload favorite restaurants from Firestore
            if (currentUser) {
                loadFavoriteRestaurants(currentUser.uid);
            }
        });
    }
}

/* ==================== LOAD FAVORITE RESTAURANTS ==================== */
async function loadFavoriteRestaurants(uid) {
    showLoading('restaurantGrid');
    
    try {
        // Get user's favorite restaurant IDs
        const favoritesSnapshot = await db.collection('users')
            .doc(uid)
            .collection('favorites')
            .get();
        
        if (favoritesSnapshot.empty) {
            showNoFavorites();
            return;
        }
        
        // Extract restaurant IDs
        const favoriteIds = [];
        favoritesSnapshot.forEach(doc => {
            favoriteIds.push(doc.id);
        });
        
        console.log(`Found ${favoriteIds.length} favorite restaurant(s)`);
        
        // Fetch restaurant details for each favorite
        // Note: Firestore 'in' queries support up to 10 items at a time
        allFavoriteRestaurants = await fetchRestaurantsByIds(favoriteIds);
        
        console.log(`Loaded ${allFavoriteRestaurants.length} favorite restaurant details`);
        
        if (allFavoriteRestaurants.length === 0) {
            showNoFavorites();
        } else {
            filterAndDisplayRestaurants();
        }
    } catch (error) {
        console.error('Error loading favorites:', error);
        document.getElementById('restaurantGrid').innerHTML = 
            '<p class="error">Error loading your favorites. Please try again later.</p>';
    }
}

// Fetch restaurant details by IDs (handles batching for >10 IDs)
async function fetchRestaurantsByIds(ids) {
    const restaurants = [];
    
    // Firestore 'in' queries support max 10 items, so we need to batch
    const batchSize = 10;
    for (let i = 0; i < ids.length; i += batchSize) {
        const batch = ids.slice(i, i + batchSize);
        
        const snapshot = await db.collection('restaurants')
            .where(firebase.firestore.FieldPath.documentId(), 'in', batch)
            .where('live', '==', true)
            .get();
        
        snapshot.forEach(doc => {
            restaurants.push({
                id: doc.id,
                ...doc.data()
            });
        });
    }
    
    return restaurants;
}

/* ==================== FILTER AND DISPLAY ==================== */
function filterAndDisplayRestaurants() {
    // Filter based on current user filters
    const filteredRestaurants = allFavoriteRestaurants.filter(restaurant =>
        matchesFilters(restaurant, currentFilters)
    );

    displayRestaurants(filteredRestaurants);
    updateResultsCount(filteredRestaurants.length);
}

function displayRestaurants(restaurants) {
    const grid = document.getElementById('restaurantGrid');
    const noResults = document.getElementById('noResults');
    const noFavorites = document.getElementById('noFavorites');

    // Hide the "no favorites" message since we have favorites
    noFavorites.style.display = 'none';

    if (restaurants.length === 0) {
        grid.innerHTML = '';
        noResults.style.display = 'block';
        return;
    }

    noResults.style.display = 'none';

    // Generate HTML for all restaurant cards (all are favorited by definition)
    grid.innerHTML = restaurants.map(restaurant => {
        return formatRestaurantCard(restaurant, true);
    }).join('');

    // Attach favorite button listeners
    attachFavoriteListeners();

    // Attach click listeners to restaurant cards
    attachRestaurantCardListeners(restaurants);
}

function attachRestaurantCardListeners(restaurants) {
    const cards = document.querySelectorAll('.restaurant-card');

    cards.forEach(card => {
        card.addEventListener('click', function(e) {
            // Don't open popup if clicking the favorite button
            if (e.target.closest('.favorite-btn')) {
                return;
            }

            const restaurantId = this.dataset.id;
            const restaurant = restaurants.find(r => r.id === restaurantId);

            if (restaurant && typeof showRestaurantPopup === 'function') {
                showRestaurantPopup(restaurant);
            }
        });
    });
}

function updateResultsCount(count) {
    const resultsCount = document.getElementById('resultsCount');
    if (resultsCount) {
        const text = count === 1 ? 'favorite restaurant' : 'favorite restaurants';
        resultsCount.textContent = `Showing ${count} ${text}`;
    }
}

function showNoFavorites() {
    const grid = document.getElementById('restaurantGrid');
    const noResults = document.getElementById('noResults');
    const noFavorites = document.getElementById('noFavorites');
    const resultsCount = document.getElementById('resultsCount');
    
    grid.innerHTML = '';
    noResults.style.display = 'none';
    noFavorites.style.display = 'block';
    
    if (resultsCount) {
        resultsCount.textContent = 'You have no saved restaurants yet';
    }
}

/* ==================== FAVORITES FUNCTIONALITY ==================== */
function attachFavoriteListeners() {
    const favoriteButtons = document.querySelectorAll('.favorite-btn');
    
    favoriteButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.stopPropagation();
            const restaurantId = this.dataset.id;
            removeFavorite(restaurantId);
        });
    });
}

function removeFavorite(restaurantId) {
    if (!currentUser) {
        return;
    }
    
    const favoriteRef = db.collection('users')
        .doc(currentUser.uid)
        .collection('favorites')
        .doc(restaurantId);
    
    // Remove from Firestore
    favoriteRef.delete()
        .then(() => {
            console.log('Removed favorite:', restaurantId);
            
            // Remove from local array
            allFavoriteRestaurants = allFavoriteRestaurants.filter(
                restaurant => restaurant.id !== restaurantId
            );
            
            // Re-render
            if (allFavoriteRestaurants.length === 0) {
                showNoFavorites();
            } else {
                filterAndDisplayRestaurants();
            }
        })
        .catch((error) => {
            console.error('Error removing favorite:', error);
            alert('Error removing favorite. Please try again.');
        });
}

/* ==================== LOGOUT ==================== */
function setupLogoutButton() {
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            auth.signOut()
                .then(() => {
                    console.log('User logged out');
                    window.location.href = 'index.html';
                })
                .catch((error) => {
                    console.error('Logout error:', error);
                    alert('Error logging out. Please try again.');
                });
        });
    }
}
