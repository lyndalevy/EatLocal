/*
======================================
GOOGLE PLACES API INTEGRATION
======================================
Handles:
- Fetching place details from Google Places API
- Displaying open/closed status
- Showing restaurant detail popup
======================================
*/

let placesService = null;
let map = null;
let initAttempts = 0;
const MAX_INIT_ATTEMPTS = 3;

// Initialize Google Places API
function initGooglePlaces() {
    try {
        initAttempts++;

        // Create a hidden map div for Places Service (if not already created)
        let mapDiv = document.getElementById('google-map-hidden');
        if (!mapDiv) {
            mapDiv = document.createElement('div');
            mapDiv.id = 'google-map-hidden';
            mapDiv.style.display = 'none';
            document.body.appendChild(mapDiv);
        }

        // Initialize map and places service
        map = new google.maps.Map(mapDiv, {
            center: { lat: 40.7128, lng: -74.0060 }, // New York coordinates
            zoom: 13
        });

        placesService = new google.maps.places.PlacesService(map);
        console.log('Google Places API initialized successfully');
    } catch (error) {
        console.error('Error initializing Google Places:', error);

        // Retry initialization
        if (initAttempts < MAX_INIT_ATTEMPTS) {
            console.log(`Retrying initialization (attempt ${initAttempts + 1}/${MAX_INIT_ATTEMPTS})...`);
            setTimeout(initGooglePlaces, 1000);
        }
    }
}

// Ensure Places Service is initialized
function ensurePlacesServiceReady() {
    return new Promise((resolve, reject) => {
        if (placesService) {
            resolve();
            return;
        }

        // The Maps script can finish loading before this file defines its
        // callback, so the callback never runs. Start the service here instead.
        if (window.google && google.maps && google.maps.places) {
            initGooglePlaces();
            if (placesService) {
                resolve();
                return;
            }
        }

        // Wait for service to be ready
        let attempts = 0;
        const checkInterval = setInterval(() => {
            attempts++;
            if (placesService) {
                clearInterval(checkInterval);
                resolve();
            } else if (attempts > 30) { // Wait up to 3 seconds
                clearInterval(checkInterval);
                reject(new Error('Places service not ready'));
            }
        }, 100);
    });
}

// Find a place by name and address
async function findPlace(restaurantName, address) {
    await ensurePlacesServiceReady();

    return new Promise((resolve, reject) => {
        const request = {
            query: `${restaurantName} ${address}`,
            fields: ['place_id', 'name', 'formatted_address', 'geometry']
        };

        placesService.findPlaceFromQuery(request, (results, status) => {
            if (status === google.maps.places.PlacesServiceStatus.OK && results && results.length > 0) {
                resolve(results[0]);
            } else {
                reject(new Error(`Place not found: ${status}`));
            }
        });
    });
}

// Get detailed place information
async function getPlaceDetails(placeId) {
    await ensurePlacesServiceReady();

    return new Promise((resolve, reject) => {
        const request = {
            placeId: placeId,
            fields: [
                'name',
                'formatted_address',
                'formatted_phone_number',
                'website',
                'opening_hours',
                'photos',
                'rating',
                'user_ratings_total',
                'price_level',
                'url',
                'utc_offset_minutes'
            ]
        };

        placesService.getDetails(request, (place, status) => {
            if (status === google.maps.places.PlacesServiceStatus.OK) {
                resolve(place);
            } else {
                reject(new Error(`Failed to get place details: ${status}`));
            }
        });
    });
}

// Check if restaurant is currently open
function isOpenNow(place) {
    if (place.opening_hours && place.opening_hours.isOpen !== undefined) {
        return place.opening_hours.isOpen();
    }
    return null; // Unknown
}

// Get opening hours text
function getOpeningHours(place) {
    if (place.opening_hours && place.opening_hours.weekday_text) {
        return place.opening_hours.weekday_text;
    }
    return null;
}

// Get photos with metadata for smart layout
function getPhotos(place, maxPhotos = 3) {
    if (place.photos && place.photos.length > 0) {
        return place.photos.slice(0, maxPhotos).map(photo => ({
            url: photo.getUrl({ maxWidth: 1200, maxHeight: 900 }),
            width: photo.width || 1,
            height: photo.height || 1,
            isPortrait: (photo.height || 1) > (photo.width || 1)
        }));
    }
    return [];
}

// Search for menu link (heuristic - check if website contains menu keywords)
function findMenuLink(website) {
    if (!website) return null;

    // Common menu page patterns
    const menuPatterns = [
        '/menu',
        '/our-menu',
        '/food-menu',
        '/restaurant-menu',
        '/menus',
        'menu.pdf',
        'menu.html'
    ];

    // Check if any pattern exists in the URL (return the actual URL if found)
    for (const pattern of menuPatterns) {
        if (website.toLowerCase().includes(pattern)) {
            return website;
        }
    }

    // Don't guess - only return menu links we're confident about
    // This avoids showing 404 links
    return null;
}

// Find online ordering link
function findOrderLink(website) {
    if (!website) return null;

    // Common online ordering patterns
    const orderPatterns = [
        '/order',
        '/order-online',
        '/online-order',
        '/delivery',
        '/takeout',
        'ubereats.com',
        'doordash.com',
        'grubhub.com',
        'seamless.com',
        'postmates.com',
        'skip.com',
        '/order-now'
    ];

    // Check if any pattern exists in the URL
    for (const pattern of orderPatterns) {
        if (website.toLowerCase().includes(pattern)) {
            return website;
        }
    }

    // Return null if no ordering link found
    return null;
}

// Export functions
window.initGooglePlaces = initGooglePlaces;
window.findPlace = findPlace;
window.getPlaceDetails = getPlaceDetails;
window.isOpenNow = isOpenNow;
window.getOpeningHours = getOpeningHours;
window.getPhotos = getPhotos;
window.findMenuLink = findMenuLink;
window.findOrderLink = findOrderLink;

// If Maps already loaded before this file ran, start the service now
if (window.google && google.maps && google.maps.places && !placesService) {
    initGooglePlaces();
}
