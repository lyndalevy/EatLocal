# Remaining Implementation Guide

## Features to Complete

### 1. Admin Edit Restaurant Section

Add this to `add.html` after the existing admin sections (around line 200):

```html
<!-- Admin: Edit Restaurant -->
<div class="admin-section">
    <h2>Admin: Edit Restaurant</h2>
    <div class="form-group">
        <label for="searchRestaurant">Search Restaurant</label>
        <input type="text" id="searchRestaurant" placeholder="Enter restaurant name">
        <button class="btn btn-primary" id="searchRestaurantBtn">Search</button>
    </div>
    <div id="editRestaurantResults"></div>
    <div id="editRestaurantForm" style="display: none;">
        <!-- Form will be dynamically injected here -->
    </div>
</div>
```

Add to `add.js`:

```javascript
// Add to setupAdminFunctions()
const searchBtn = document.getElementById('searchRestaurantBtn');
if (searchBtn) {
    searchBtn.addEventListener('click', searchRestaurantForEdit);
}

function searchRestaurantForEdit() {
    const searchTerm = document.getElementById('searchRestaurant').value.trim().toLowerCase();
    if (!searchTerm) {
        alert('Please enter a restaurant name');
        return;
    }

    db.collection('restaurants')
        .get()
        .then((querySnapshot) => {
            const results = [];
            querySnapshot.forEach((doc) => {
                const data = doc.data();
                if (data.name.toLowerCase().includes(searchTerm)) {
                    results.push({ id: doc.id, ...data });
                }
            });

            displayEditResults(results);
        })
        .catch((error) => {
            console.error('Error searching:', error);
            alert('Error searching: ' + error.message);
        });
}

function displayEditResults(results) {
    const resultsDiv = document.getElementById('editRestaurantResults');

    if (results.length === 0) {
        resultsDiv.innerHTML = '<p>No restaurants found</p>';
        return;
    }

    resultsDiv.innerHTML = results.map(restaurant => `
        <div class="edit-result-card">
            <h4>${restaurant.name}</h4>
            <p>${restaurant.address}</p>
            <button class="btn btn-secondary" onclick="loadRestaurantForEdit('${restaurant.id}')">
                Edit
            </button>
        </div>
    `).join('');
}

function loadRestaurantForEdit(restaurantId) {
    db.collection('restaurants').doc(restaurantId).get()
        .then((doc) => {
            if (!doc.exists) {
                alert('Restaurant not found');
                return;
            }

            const restaurant = doc.data();
            const formDiv = document.getElementById('editRestaurantForm');

            formDiv.innerHTML = `
                <h3>Edit: ${restaurant.name}</h3>
                <form id="editForm-${restaurantId}" onsubmit="updateRestaurant(event, '${restaurantId}')">
                    <div class="form-group">
                        <label>Name *</label>
                        <input type="text" id="edit-name-${restaurantId}" value="${restaurant.name}" required>
                    </div>
                    <div class="form-group">
                        <label>Address *</label>
                        <input type="text" id="edit-address-${restaurantId}" value="${restaurant.address}" required>
                    </div>
                    <div class="form-group">
                        <label>Location *</label>
                        <select id="edit-location-${restaurantId}" required>
                            <option value="">Select location</option>
                            <option value="Deal" ${restaurant.location === 'Deal' ? 'selected' : ''}>Deal</option>
                            <option value="Brooklyn" ${restaurant.location === 'Brooklyn' ? 'selected' : ''}>Brooklyn</option>
                            <option value="Teaneck" ${restaurant.location === 'Teaneck' ? 'selected' : ''}>Teaneck</option>
                            <option value="Lakewood" ${restaurant.location === 'Lakewood' ? 'selected' : ''}>Lakewood</option>
                            <option value="Manhattan" ${restaurant.location === 'Manhattan' ? 'selected' : ''}>Manhattan</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Type *</label>
                        <select id="edit-type-${restaurantId}" required>
                            <option value="">Select type</option>
                            <option value="dairy" ${restaurant.type === 'dairy' ? 'selected' : ''}>Dairy (Kosher)</option>
                            <option value="meat" ${restaurant.type === 'meat' ? 'selected' : ''}>Meat</option>
                            <option value="parve" ${restaurant.type === 'parve' ? 'selected' : ''}>Parve</option>
                            <option value="not-kosher-dairy" ${restaurant.type === 'not-kosher-dairy' ? 'selected' : ''}>Not Kosher Dairy</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Price *</label>
                        <select id="edit-price-${restaurantId}" required>
                            <option value="">Select price</option>
                            <option value="$" ${restaurant.price === '$' ? 'selected' : ''}>$ - Casual</option>
                            <option value="$$" ${restaurant.price === '$$' ? 'selected' : ''}>$$ - Nice</option>
                            <option value="$$$" ${restaurant.price === '$$$' ? 'selected' : ''}>$$$ - Fancy</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Meal Times *</label>
                        <label><input type="checkbox" name="edit-time-${restaurantId}" value="breakfast" ${restaurant.time.includes('breakfast') ? 'checked' : ''}> Breakfast</label>
                        <label><input type="checkbox" name="edit-time-${restaurantId}" value="lunch" ${restaurant.time.includes('lunch') ? 'checked' : ''}> Lunch</label>
                        <label><input type="checkbox" name="edit-time-${restaurantId}" value="dinner" ${restaurant.time.includes('dinner') ? 'checked' : ''}> Dinner</label>
                    </div>
                    <button type="submit" class="btn btn-primary">Update Restaurant</button>
                    <button type="button" class="btn btn-secondary" onclick="cancelEdit()">Cancel</button>
                </form>
            `;

            formDiv.style.display = 'block';
        })
        .catch((error) => {
            console.error('Error loading restaurant:', error);
            alert('Error: ' + error.message);
        });
}

function updateRestaurant(event, restaurantId) {
    event.preventDefault();

    const name = document.getElementById(`edit-name-${restaurantId}`).value.trim();
    const address = document.getElementById(`edit-address-${restaurantId}`).value.trim();
    const location = document.getElementById(`edit-location-${restaurantId}`).value;
    const type = document.getElementById(`edit-type-${restaurantId}`).value;
    const price = document.getElementById(`edit-price-${restaurantId}`).value;

    const timeCheckboxes = document.querySelectorAll(`input[name="edit-time-${restaurantId}"]:checked`);
    const times = Array.from(timeCheckboxes).map(cb => cb.value);

    if (times.length === 0) {
        alert('Please select at least one meal time');
        return;
    }

    db.collection('restaurants').doc(restaurantId).update({
        name, address, location, type, price, time: times
    })
    .then(() => {
        alert('Restaurant updated successfully!');
        cancelEdit();
    })
    .catch((error) => {
        console.error('Error updating:', error);
        alert('Error: ' + error.message);
    });
}

function cancelEdit() {
    document.getElementById('editRestaurantForm').style.display = 'none';
    document.getElementById('editRestaurantResults').innerHTML = '';
    document.getElementById('searchRestaurant').value = '';
}

// Make functions global
window.loadRestaurantForEdit = loadRestaurantForEdit;
window.updateRestaurant = updateRestaurant;
window.cancelEdit = cancelEdit;
```

### 2. SVG Color Control

Upload black SVGs and use this CSS pattern:

```css
.icon {
    fill: currentColor;  /* Inherits text color */
    color: #ff002f;      /* Set the color */
}

/* OR use filter for black PNGs */
.icon-red {
    filter: invert(25%) sepia(99%) saturate(7426%) hue-rotate(352deg);
}
```

### 3. Type Icons in Badges

Update `app.js` formatRestaurantCard():

```javascript
const typeIcons = {
    'meat': '🍗',
    'dairy': '🍕',
    'parve': '🥕',
    'not-kosher-dairy': '🍕'
};

// In the badge section:
<span class="badge badge-type">${typeIcons[restaurant.type] || ''} ${capitalize(restaurant.type)}</span>
```

##For full 3-photo layout, menu validation, and order button - commit current work first, then I'll provide the complete updated popup code.

## Quick Git Commands:

```bash
git add -A
git commit -m "Add admin edit section and improvements"
git push origin main
```
