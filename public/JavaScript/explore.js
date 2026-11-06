/* 
======================================
EXPLORE PAGE JAVASCRIPT
======================================
Handles:
- Loading restaurants from Firestore
- Real-time filtering
- Favorite/unfavorite functionality
====================================== 
*/

// State management
let allRestaurants = [];
let userFavorites = new Set();
let currentFilters = {
    location: [],
    type: [],
    price: [],
    time: []
};

// Initialize explore page when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeExplorePage();
});

/* ==================== INITIALIZATION ==================== */
function initializeExplorePage() {
    setupFilterButtons();
    setupClearFilters();
    setupRefreshButton();
    setupNewRestaurantsFilter();
    loadRestaurants();
    observeAuthForFavorites();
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
            // Reload restaurants from Firestore
            loadRestaurants();
        });
    }
}

function setupNewRestaurantsFilter() {
    const checkbox = document.getElementById('newRestaurantsOnly');

    if (checkbox) {
        checkbox.addEventListener('change', function() {
            filterAndDisplayRestaurants();
        });
    }
}

/* ==================== LOAD RESTAURANTS FROM FIRESTORE ==================== */
function loadRestaurants() {
    showLoading('restaurantGrid');

    // Query Firestore for all restaurants
    db.collection('restaurants')
        .get()
        .then((querySnapshot) => {
            allRestaurants = [];

            querySnapshot.forEach((doc) => {
                const data = doc.data();
                // Only include restaurants that are live or don't have the live field
                if (data.live !== false) {
                    allRestaurants.push({
                        id: doc.id,
                        ...data
                    });
                }
            });

            console.log(`Loaded ${allRestaurants.length} restaurants`);
            filterAndDisplayRestaurants();
        })
        .catch((error) => {
            console.error('Error loading restaurants:', error);
            document.getElementById('restaurantGrid').innerHTML =
                '<p class="error">Error loading restaurants. Please try again later.</p>';
        });
}

/* ==================== FILTER AND DISPLAY ==================== */
function filterAndDisplayRestaurants() {
    let restaurantsToDisplay = allRestaurants;

    // Filter for new restaurants only if checkbox is checked
    const newOnlyCheckbox = document.getElementById('newRestaurantsOnly');
    if (newOnlyCheckbox && newOnlyCheckbox.checked) {
        restaurantsToDisplay = restaurantsToDisplay.filter(restaurant =>
            !userFavorites.has(restaurant.id)
        );
    }

    // Filter based on current user filters
    const filteredRestaurants = restaurantsToDisplay.filter(restaurant =>
        matchesFilters(restaurant, currentFilters)
    );

    displayRestaurants(filteredRestaurants);
    updateResultsCount(filteredRestaurants.length);
}

function displayRestaurants(restaurants) {
    const grid = document.getElementById('restaurantGrid');
    const noResults = document.getElementById('noResults');

    if (restaurants.length === 0) {
        grid.innerHTML = '';
        noResults.style.display = 'block';
        return;
    }

    noResults.style.display = 'none';

    // Generate HTML for all restaurant cards
    grid.innerHTML = restaurants.map(restaurant => {
        const isFavorited = userFavorites.has(restaurant.id);
        return formatRestaurantCard(restaurant, isFavorited);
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
        const text = count === 1 ? 'restaurant' : 'restaurants';
        resultsCount.textContent = `Showing ${count} ${text}`;
    }
}

/* ==================== FAVORITES FUNCTIONALITY ==================== */
function observeAuthForFavorites() {
    auth.onAuthStateChanged(function(user) {
        if (user) {
            loadUserFavorites(user.uid);
        } else {
            userFavorites.clear();
            // Refresh display to show empty hearts
            filterAndDisplayRestaurants();
        }
    });
}


function loadUserFavorites(uid) {
    db.collection('users')
        .doc(uid)
        .collection('favorites')
        .get()
        .then((querySnapshot) => {
            userFavorites.clear();
            querySnapshot.forEach((doc) => {
                userFavorites.add(doc.id);
            });
            
            // Refresh display with favorite states
            filterAndDisplayRestaurants();
        })
        .catch((error) => {
            console.error('Error loading favorites:', error);
        });
}

function attachFavoriteListeners() {
    const favoriteButtons = document.querySelectorAll('.favorite-btn');
    console.log('Attaching favorite listeners to', favoriteButtons.length, 'buttons');

    favoriteButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.stopPropagation();
            console.log('Favorite button clicked!');
            const restaurantId = this.dataset.id;
            console.log('Restaurant ID:', restaurantId);
            toggleFavorite(restaurantId, this);
        });
    });
}

function toggleFavorite(restaurantId, buttonElement) {
    console.log('toggleFavorite called for:', restaurantId);
    console.log('currentUser:', currentUser);
    console.log('buttonElement:', buttonElement);

    // Check if user is logged in
    if (!currentUser) {
        alert('Please log in to save favorites');
        window.location.href = 'login.html';
        return;
    }

    const isFavorited = userFavorites.has(restaurantId);
    console.log('Is currently favorited:', isFavorited);

    const favoriteRef = db.collection('users')
        .doc(currentUser.uid)
        .collection('favorites')
        .doc(restaurantId);

    if (isFavorited) {
        // Remove from favorites
        console.log('Removing from favorites...');
        favoriteRef.delete()
            .then(() => {
                console.log('Successfully removed favorite');
                userFavorites.delete(restaurantId);
                buttonElement.classList.remove('favorited');
                buttonElement.classList.add('not-favorited');
                buttonElement.textContent = '🤍';
            })
            .catch((error) => {
                console.error('Error removing favorite:', error);
                console.error('Error code:', error.code);
                console.error('Error message:', error.message);

                let errorMsg = 'Error removing favorite: ';
                if (error.code === 'permission-denied') {
                    errorMsg += 'Permission denied. Make sure Firestore security rules allow users to delete their favorites.';
                } else {
                    errorMsg += error.message;
                }
                alert(errorMsg);
            });
    } else {
        // Add to favorites
        console.log('Adding to favorites...');
        const restaurant = allRestaurants.find(r => r.id === restaurantId);

        if (!restaurant) {
            console.error('Restaurant not found:', restaurantId);
            alert('Error: Restaurant not found');
            return;
        }

        console.log('Adding restaurant:', restaurant.name);

        favoriteRef.set({
            restaurantId: restaurantId,
            name: restaurant.name,
            addedAt: firebase.firestore.FieldValue.serverTimestamp()
        })
            .then(() => {
                console.log('Successfully added favorite');
                userFavorites.add(restaurantId);
                buttonElement.classList.remove('not-favorited');
                buttonElement.classList.add('favorited');
                buttonElement.textContent = '❤️';
            })
            .catch((error) => {
                console.error('Error adding favorite:', error);
                console.error('Error code:', error.code);
                console.error('Error message:', error.message);

                let errorMsg = 'Error adding favorite: ';
                if (error.code === 'permission-denied') {
                    errorMsg += 'Permission denied. Make sure Firestore security rules allow users to write to their favorites collection.';
                } else {
                    errorMsg += error.message;
                }
                alert(errorMsg);
            });
    }
}
