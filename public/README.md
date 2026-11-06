# Eat Local Kosher

A web application for discovering and sharing local kosher restaurants.

## Features

- **User Authentication**: Sign up and log in with Firebase Authentication
- **Restaurant Browsing**: Browse kosher restaurants with multi-select filters (location, type, price, meal times)
- **Favorites System**: Save your favorite restaurants for easy access
- **Admin Panel**: Special admin interface for managing restaurants and approving user suggestions
- **Google Places Integration**: View real-time restaurant information including:
  - Photos
  - Open/closed status
  - Operating hours
  - Phone numbers
  - Ratings and reviews
  - Links to Google Maps, website, and menu
- **Responsive Design**: Mobile-friendly interface

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Firebase Authentication & Firestore
- **APIs**: Google Maps Places API
- **Fonts**: Calistoga (headers), Gabarito (body text)

## Setup Instructions

### 1. Firebase Configuration

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable Authentication with Email/Password provider
3. Create a Firestore database
4. Update `JavaScript/firebase.js` with your Firebase configuration:

```javascript
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};
```

### 2. Firestore Security Rules

Add these rules in Firebase Console → Firestore Database → Rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null && request.auth.uid == 'YOUR_ADMIN_UID';
    }

    match /suggestions/{suggestionId} {
      allow create: if request.auth != null;
      allow read, update, delete: if isAdmin();
    }

    match /restaurants/{restaurantId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      match /favorites/{favoriteId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

Replace `YOUR_ADMIN_UID` with your actual admin user ID.

### 3. Google Maps API Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable these APIs:
   - Places API
   - Maps JavaScript API
4. Create an API key (Credentials → Create Credentials → API Key)
5. Update the API key in these files:
   - `explore.html` (line ~119)
   - `profile.html` (line ~135)

Replace `YOUR_API_KEY` with your actual Google Maps API key.

**Optional**: Restrict your API key in Google Cloud Console for security.

### 4. Admin Configuration

Update the admin user ID in `JavaScript/add.js`:

```javascript
const ADMIN_UID = 'YOUR_ADMIN_USER_ID';
```

## Running Locally

Don't open the HTML files directly from Finder: browsers block the Firebase module on `file://` pages, so no restaurants load. Start a local server from this folder instead:

```bash
python3 -m http.server 5174
```

Then open http://localhost:5174/explore.html

## File Structure

```
EatLocal/
├── index.html              # Home page
├── featured.html           # Featured restaurants
├── add.html               # Suggest/add restaurants
├── explore.html           # Browse restaurants
├── profile.html           # My saved restaurants
├── settings.html          # Profile settings
├── login.html             # Login/signup
├── styles.css             # Global styles
├── JavaScript/
│   ├── firebase.js        # Firebase configuration
│   ├── app.js            # Global app functionality
│   ├── explore.js        # Restaurant browsing
│   ├── profile.js        # User profile & favorites
│   ├── settings.js       # Profile settings
│   ├── add.js            # Restaurant suggestions & admin
│   ├── login.js          # Authentication
│   ├── googlePlaces.js   # Google Places API integration
│   └── restaurantPopup.js # Restaurant detail popup
└── README.md
```

## Usage

### For Users

1. **Sign Up**: Create an account with email and password
2. **Browse**: Use the Explore page to find restaurants with filters
3. **Save Favorites**: Click the heart icon to save restaurants
4. **View Details**: Click any restaurant card to see detailed information
5. **Suggest Restaurants**: Use the Add page to suggest new restaurants

### For Admins

1. **Direct Add**: Add restaurants directly without approval
2. **Approve Suggestions**: Review and approve user-submitted restaurant suggestions
3. **Manage Restaurants**: Edit or remove existing restaurants

## Database Collections

### `restaurants`
- Restaurant information (name, address, location, type, price, times, etc.)
- Google Place ID for API integration

### `suggestions`
- User-submitted restaurant suggestions
- Status: pending, approved, or rejected

### `users`
- User profile information (name, email)
- Subcollection: `favorites` (saved restaurants)

## Contributing

This project was built with assistance from Claude Code.

## License

© 2025 Eat Local Kosher. Made by Studio L.
