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

// Initialize Google Places API
function initGooglePlaces() {
    // Create a hidden map div for Places Service
    const mapDiv = document.createElement('div');
    mapDiv.id = 'google-map-hidden';
    mapDiv.style.display = 'none';
    document.body.appendChild(mapDiv);

    // Initialize map and places service
    map = new google.maps.Map(mapDiv, {
        center: { lat: 40.7128, lng: -74.0060 }, // New York coordinates
        zoom: 13
    });

    placesService = new google.maps.places.PlacesService(map);
    console.log('Google Places API initialized');
}

// Find a place by name and address
function findPlace(restaurantName, address) {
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
function getPlaceDetails(placeId) {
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

// Get photos
function getPhotos(place, maxPhotos = 5) {
    if (place.photos && place.photos.length > 0) {
        return place.photos.slice(0, maxPhotos).map(photo =>
            photo.getUrl({ maxWidth: 800, maxHeight: 600 })
        );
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
        '/restaurant-menu'
    ];

    // Check if any pattern exists in the URL
    for (const pattern of menuPatterns) {
        if (website.toLowerCase().includes(pattern)) {
            return website;
        }
    }

    // Return base website + /menu as a guess
    try {
        const url = new URL(website);
        return `${url.origin}/menu`;
    } catch (e) {
        return website;
    }
}

// Export functions
window.initGooglePlaces = initGooglePlaces;
window.findPlace = findPlace;
window.getPlaceDetails = getPlaceDetails;
window.isOpenNow = isOpenNow;
window.getOpeningHours = getOpeningHours;
window.getPhotos = getPhotos;
window.findMenuLink = findMenuLink;
