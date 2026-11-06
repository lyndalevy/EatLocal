/* 
======================================
MAIN APP JAVASCRIPT
======================================
Global functionality used across all pages:
- Navigation updates based on auth state
- Mobile menu toggle
- Auth state observer
====================================== 
*/

// Global current user variable
let currentUser = null;

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

// Initialize app functionality
function initializeApp() {
    setupMobileMenu();

    if (!window.db || !window.auth) {
        showFirebaseUnavailable();
        return;
    }

    observeAuthState();
}

/* ==================== FIREBASE LOAD FAILURE ==================== */
// firebase.js is an ES module. Browsers block modules on pages opened directly
// from disk (file://), and a network failure can stop it too. Without this,
// pages sit on their loading state forever.
function getFirebaseUnavailableMessage() {
    if (window.location.protocol === 'file:') {
        return 'This page was opened as a file, so it can\'t reach the restaurant database. ' +
            'Use <a href="https://eat-local-9e1fc.web.app">the live site</a> or run it from a local server (see README).';
    }
    return 'Couldn\'t connect to the restaurant database. Check your connection and reload the page.';
}

function showFirebaseUnavailable() {
    const banner = document.createElement('p');
    banner.className = 'error';
    banner.setAttribute('role', 'alert');
    banner.style.cssText = 'margin: 0; padding: 16px; text-align: center;';
    banner.innerHTML = getFirebaseUnavailableMessage();
    document.body.prepend(banner);

    const resultsCount = document.getElementById('resultsCount');
    if (resultsCount) resultsCount.textContent = '';
}

/* ==================== MOBILE MENU ==================== */
function setupMobileMenu() {
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const navLinks = document.querySelector('.nav-links');

    if (mobileMenuToggle && navLinks) {
        mobileMenuToggle.addEventListener('click', function() {
            navLinks.classList.toggle('active');
        });

        // Close menu when clicking on a link
        const links = navLinks.querySelectorAll('a');
        links.forEach(link => {
            link.addEventListener('click', function() {
                navLinks.classList.remove('active');
            });
        });
    }
}

/* ==================== AUTH STATE OBSERVER ==================== */
function observeAuthState() {
    auth.onAuthStateChanged(function(user) {
        currentUser = user;
        updateNavigation(user);
    });
}

// Update navigation based on authentication state
function updateNavigation(user) {
    const profileLink = document.getElementById('profileLink');
    const settingsLink = document.getElementById('settingsLink');

    if (profileLink) {
        if (user) {
            // User is logged in
            profileLink.textContent = 'My Eats';
            profileLink.href = 'profile.html';
            // Show Profile link
            if (settingsLink) {
                settingsLink.style.display = 'inline';
            }
        } else {
            // User is not logged in
            profileLink.textContent = 'Log In / Sign Up';
            profileLink.href = 'login.html';
            // Hide Profile link
            if (settingsLink) {
                settingsLink.style.display = 'none';
            }
        }
    }
}

/* ==================== UTILITY FUNCTIONS ==================== */

// Check if user is logged in (for pages that require auth)
function requireAuth() {
    return new Promise((resolve, reject) => {
        const unsubscribe = auth.onAuthStateChanged(function(user) {
            unsubscribe();
            if (user) {
                resolve(user);
            } else {
                // Redirect to login page
                window.location.href = 'login.html';
                reject(new Error('Not authenticated'));
            }
        });
    });
}

// Show loading state
function showLoading(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        // Skip the spinner if Firebase never loaded: the query that would clear it can't run
        element.innerHTML = window.db
            ? '<div class="loading"><div class="spinner"></div></div>'
            : `<p class="error">${getFirebaseUnavailableMessage()}</p>`;
    }
}

// Show error message
function showError(message, elementId = null) {
    if (elementId) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = message;
            element.style.display = 'block';
        }
    } else {
        alert(message);
    }
}

// Clear error message
function clearError(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.textContent = '';
        element.style.display = 'none';
    }
}

// Format restaurant data for display
function formatRestaurantCard(restaurant, isFavorited = false) {
    const times = Array.isArray(restaurant.time) ? restaurant.time : [restaurant.time];
    const timeBadges = times.map(time =>
        `<span class="badge badge-time">${capitalize(time)}</span>`
    ).join('');

    const typeIcon = getTypeIcon(restaurant.type);
    const typeLabel = capitalize(restaurant.type);

    const heartIcon = isFavorited ? renderIcon('heart-filled', 'favorite-icon filled') : renderIcon('heart-empty', 'favorite-icon');

    return `
        <div class="restaurant-card" data-id="${restaurant.id}" style="cursor: pointer;">
            <button class="favorite-btn ${isFavorited ? 'favorited' : 'not-favorited'}"
                    data-id="${restaurant.id}"
                    aria-label="Favorite">
                ${heartIcon}
            </button>
            <h3>${restaurant.name}</h3>
            <p class="address">${restaurant.address || 'Address not available'}</p>
            <div class="card-badges">
                <span class="badge badge-location">${restaurant.location}</span>
                <span class="badge badge-type">${typeIcon} ${typeLabel}</span>
                <span class="badge badge-price">${restaurant.price}</span>
                ${timeBadges}
            </div>
        </div>
    `;
}

// Capitalize first letter of string
function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// Check if restaurant matches current filters
function matchesFilters(restaurant, filters) {
    // Location filter - if any locations are selected, restaurant must match one of them
    if (filters.location && filters.location.length > 0) {
        if (!filters.location.includes(restaurant.location)) {
            return false;
        }
    }

    // Type filter - if any types are selected, restaurant must match one of them
    if (filters.type && filters.type.length > 0) {
        if (!filters.type.includes(restaurant.type)) {
            return false;
        }
    }

    // Price filter - if any prices are selected, restaurant must match one of them
    if (filters.price && filters.price.length > 0) {
        if (!filters.price.includes(restaurant.price)) {
            return false;
        }
    }

    // Time filter - if any times are selected, restaurant must offer at least one of them
    if (filters.time && filters.time.length > 0) {
        const restaurantTimes = Array.isArray(restaurant.time) ? restaurant.time : [restaurant.time];
        const hasMatchingTime = filters.time.some(filterTime =>
            restaurantTimes.includes(filterTime)
        );
        if (!hasMatchingTime) {
            return false;
        }
    }

    return true;
}

/* ==================== ICON HELPERS ==================== */

// Render an SVG icon
function renderIcon(iconName, className = '') {
    return `<img src="icons/${iconName}.svg" class="icon ${className}" alt="">`;
}

// Generate star rating with half stars
function generateStarRating(rating) {
    if (!rating) return '';

    let stars = '';
    const fullStars = Math.floor(rating);
    const decimal = rating - fullStars;

    // Add full stars
    for (let i = 0; i < fullStars; i++) {
        stars += renderIcon('star', 'star-icon');
    }

    // Add half star if decimal is between 0.25 and 0.75
    if (decimal >= 0.25 && decimal <= 0.75) {
        stars += renderIcon('star-half', 'star-icon');
    } else if (decimal > 0.75) {
        // Round up - add another full star
        stars += renderIcon('star', 'star-icon');
    }

    return stars;
}

// Get type icon based on restaurant type
function getTypeIcon(type) {
    const typeIcons = {
        'meat': 'chicken-black',
        'dairy': 'pizza-black',
        'parve': 'carrot-black'
    };

    const iconName = typeIcons[type] || 'question-mark';
    return renderIcon(iconName, 'type-icon');
}

// Export utility functions to window for use in other scripts
window.requireAuth = requireAuth;
window.showLoading = showLoading;
window.showError = showError;
window.clearError = clearError;
window.formatRestaurantCard = formatRestaurantCard;
window.capitalize = capitalize;
window.matchesFilters = matchesFilters;
window.renderIcon = renderIcon;
window.generateStarRating = generateStarRating;
window.getTypeIcon = getTypeIcon;
