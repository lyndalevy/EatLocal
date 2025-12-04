/*
======================================
RESTAURANT DETAIL POPUP
======================================
Handles:
- Displaying restaurant detail popup
- Integrating Google Places data
- Showing photos, hours, contact info
- Action buttons (menu, reservations, etc.)
======================================
*/

let currentPopupRestaurant = null;

// Show restaurant detail popup
async function showRestaurantPopup(restaurant) {
    currentPopupRestaurant = restaurant;

    // Create popup overlay
    const overlay = document.createElement('div');
    overlay.className = 'restaurant-popup-overlay';
    overlay.id = 'restaurantPopupOverlay';

    // Show loading state first
    overlay.innerHTML = `
        <div class="restaurant-popup">
            <button class="popup-close-btn" onclick="closeRestaurantPopup()">&times;</button>
            <div class="popup-content">
                <div class="loading">
                    <div class="spinner"></div>
                    <p>Loading restaurant details...</p>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    // Close on overlay click
    overlay.addEventListener('click', function(e) {
        if (e.target === overlay) {
            closeRestaurantPopup();
        }
    });

    // Prevent body scroll
    document.body.style.overflow = 'hidden';

    // Fetch Google Places data
    try {
        let placeData = null;

        // Check if we already have a Google Place ID stored
        if (restaurant.googlePlaceId) {
            placeData = await getPlaceDetails(restaurant.googlePlaceId);
        } else {
            // Search for the place
            try {
                const place = await findPlace(restaurant.name, restaurant.address);
                if (place && place.place_id) {
                    placeData = await getPlaceDetails(place.place_id);

                    // Store the Place ID in Firestore for future use
                    if (currentUser && currentUser.uid === 'bAU5u9c9JVQVTc7qmmnkRujJUB72') {
                        // Only admin can update
                        db.collection('restaurants').doc(restaurant.id).update({
                            googlePlaceId: place.place_id
                        }).catch(err => console.error('Error saving Place ID:', err));
                    }
                }
            } catch (searchError) {
                console.log('Could not find place on Google:', searchError);
            }
        }

        // Render popup with data
        renderPopupContent(restaurant, placeData);
    } catch (error) {
        console.error('Error loading place details:', error);
        // Render popup without Google data
        renderPopupContent(restaurant, null);
    }
}

// Render popup content
function renderPopupContent(restaurant, placeData) {
    const overlay = document.getElementById('restaurantPopupOverlay');
    if (!overlay) return;

    // Get photos (up to 3)
    const photos = placeData ? getPhotos(placeData, 3) : [];

    // Smart photo layout based on aspect ratios
    let photoHTML = '';
    if (photos.length === 0) {
        photoHTML = `<div class="popup-no-image">${renderIcon('question-mark', 'no-image-icon')}</div>`;
    } else if (photos.length === 1) {
        photoHTML = `<img src="${photos[0].url}" alt="${restaurant.name}" class="popup-image single">`;
    } else if (photos.length === 2) {
        // Two photos side by side
        photoHTML = `
            <div class="popup-photo-grid two-photos">
                <img src="${photos[0].url}" alt="${restaurant.name}" class="popup-image">
                <img src="${photos[1].url}" alt="${restaurant.name}" class="popup-image">
            </div>
        `;
    } else {
        // Three photos - smart layout based on first photo's aspect ratio
        if (photos[0].isPortrait) {
            // Portrait large on left, two smaller stacked on right
            photoHTML = `
                <div class="popup-photo-grid portrait-layout">
                    <img src="${photos[0].url}" alt="${restaurant.name}" class="popup-image large">
                    <div class="popup-photo-stack">
                        <img src="${photos[1].url}" alt="${restaurant.name}" class="popup-image small">
                        <img src="${photos[2].url}" alt="${restaurant.name}" class="popup-image small">
                    </div>
                </div>
            `;
        } else {
            // Landscape - one large on top, two smaller below
            photoHTML = `
                <div class="popup-photo-grid landscape-layout">
                    <img src="${photos[0].url}" alt="${restaurant.name}" class="popup-image large">
                    <div class="popup-photo-row">
                        <img src="${photos[1].url}" alt="${restaurant.name}" class="popup-image small">
                        <img src="${photos[2].url}" alt="${restaurant.name}" class="popup-image small">
                    </div>
                </div>
            `;
        }
    }

    // Get open/closed status
    let statusHTML = '';
    if (placeData && placeData.opening_hours) {
        const isOpen = isOpenNow(placeData);
        if (isOpen !== null) {
            statusHTML = `
                <div class="popup-status ${isOpen ? 'open' : 'closed'}">
                    ${isOpen ? renderIcon('open', 'status-icon') + ' Open Now' : renderIcon('closed', 'status-icon') + ' Closed'}
                </div>
            `;
        }
    }

    // Get hours
    const hours = placeData ? getOpeningHours(placeData) : null;
    const hoursHTML = hours ? `
        <div class="popup-info-item">
            <div class="popup-info-icon">${renderIcon('clock')}</div>
            <div class="popup-info-text">
                <h4>Hours</h4>
                <ul class="popup-hours-list">
                    ${hours.map(day => `<li>${day}</li>`).join('')}
                </ul>
            </div>
        </div>
    ` : '';

    // Get phone
    const phoneHTML = placeData && placeData.formatted_phone_number ? `
        <div class="popup-info-item">
            <div class="popup-info-icon">${renderIcon('phone')}</div>
            <div class="popup-info-text">
                <h4>Phone</h4>
                <p><a href="tel:${placeData.formatted_phone_number}">${placeData.formatted_phone_number}</a></p>
            </div>
        </div>
    ` : '';

    // Get rating
    const ratingHTML = placeData && placeData.rating ? `
        <div class="popup-rating">
            <span class="popup-stars">${generateStarRating(placeData.rating)}</span>
            <span class="popup-rating-text">${placeData.rating} (${placeData.user_ratings_total || 0} reviews)</span>
        </div>
    ` : '';

    // Action buttons
    const website = placeData ? placeData.website : null;
    const googleMapsUrl = placeData ? placeData.url : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(restaurant.name + ' ' + restaurant.address)}`;
    const menuUrl = website ? findMenuLink(website) : null;
    const orderUrl = website ? findOrderLink(website) : null;

    // Check if restaurant is open for order button state
    const isOpen = placeData && placeData.opening_hours ? isOpenNow(placeData) : null;

    const times = Array.isArray(restaurant.time) ? restaurant.time : [restaurant.time];
    const timeBadges = times.map(time =>
        `<span class="badge badge-time">${capitalize(time)}</span>`
    ).join('');

    const typeIcon = getTypeIcon(restaurant.type);
    const typeLabel = restaurant.type === 'not-kosher-dairy' ? 'Not Kosher Dairy' : capitalize(restaurant.type);

    overlay.innerHTML = `
        <div class="restaurant-popup">
            <button class="popup-close-btn" onclick="closeRestaurantPopup()">&times;</button>

            <!-- Images -->
            <div class="popup-images">
                ${photoHTML}
            </div>

            <!-- Content -->
            <div class="popup-content">
                <div class="popup-header">
                    <h2>${restaurant.name}</h2>
                    ${ratingHTML}
                    ${statusHTML}
                </div>

                <!-- Badges -->
                <div class="popup-badges">
                    <span class="badge badge-location">${restaurant.location}</span>
                    <span class="badge badge-type">${typeIcon} ${typeLabel}</span>
                    <span class="badge badge-price">${restaurant.price}</span>
                    ${timeBadges}
                </div>

                <!-- Info Grid -->
                <div class="popup-info-grid">
                    <!-- Address -->
                    <div class="popup-info-item">
                        <div class="popup-info-icon">${renderIcon('pin')}</div>
                        <div class="popup-info-text">
                            <h4>Address</h4>
                            <p>${restaurant.address || 'Address not available'}</p>
                        </div>
                    </div>

                    ${phoneHTML}
                    ${hoursHTML}
                </div>

                <!-- Action Buttons -->
                <div class="popup-actions">
                    <a href="${googleMapsUrl}" target="_blank" class="popup-action-btn primary">
                        ${renderIcon('pin', 'btn-icon')} View on Google Maps
                    </a>

                    ${website ? `
                        <a href="${website}" target="_blank" class="popup-action-btn secondary">
                            ${renderIcon('globe', 'btn-icon')} Visit Website
                        </a>
                    ` : ''}

                    ${menuUrl ? `
                        <a href="${menuUrl}" target="_blank" class="popup-action-btn tertiary">
                            ${renderIcon('file', 'btn-icon')} View Menu
                        </a>
                    ` : ''}

                    <a href="${orderUrl || website || googleMapsUrl}"
                       target="_blank"
                       class="popup-action-btn order ${isOpen === false ? 'disabled' : ''}"
                       ${isOpen === false ? 'onclick="event.preventDefault(); alert(\'Restaurant is currently closed\'); return false;"' : ''}>
                        ${renderIcon('globe', 'btn-icon')} Order Online ${isOpen === false ? '(Closed)' : ''}
                    </a>
                </div>

                ${!placeData ? `
                    <p style="text-align: center; color: #30302f; margin-top: 1rem; font-size: 0.9rem;">
                        ${renderIcon('info', 'info-icon')} Some information may be limited. Visit Google Maps for more details.
                    </p>
                ` : ''}
            </div>
        </div>
    `;

    // Reattach close overlay listener
    overlay.addEventListener('click', function(e) {
        if (e.target === overlay) {
            closeRestaurantPopup();
        }
    });
}

// Close popup
function closeRestaurantPopup() {
    const overlay = document.getElementById('restaurantPopupOverlay');
    if (overlay) {
        overlay.remove();
    }

    // Restore body scroll
    document.body.style.overflow = 'auto';

    currentPopupRestaurant = null;
}

// Export functions
window.showRestaurantPopup = showRestaurantPopup;
window.closeRestaurantPopup = closeRestaurantPopup;
