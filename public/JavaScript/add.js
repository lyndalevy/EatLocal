/* 
======================================
ADD PAGE JAVASCRIPT
======================================
Handles:
- Form validation
- Character counting
- Submission to Firestore 'suggestions' collection
- Success message display
====================================== 
*/

// Admin user ID
const ADMIN_UID = 'bAU5u9c9JVQVTc7qmmnkRujJUB72';

// Initialize add page when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeAddPage();
});

/* ==================== INITIALIZATION ==================== */
function initializeAddPage() {
    setupFormValidation();
    setupCharacterCounter();
    setupFormSubmission();
    setupAddAnotherButton();
    checkAdminStatus();
}

/* ==================== FORM VALIDATION ==================== */
function setupFormValidation() {
    const form = document.getElementById('suggestionForm');
    const nameInput = document.getElementById('restaurantName');
    const areaSelect = document.getElementById('area');
    const typeSelect = document.getElementById('type');
    const priceSelect = document.getElementById('price');

    // Real-time validation for name
    if (nameInput) {
        let duplicateCheckTimeout;
        nameInput.addEventListener('blur', function() {
            validateName();
            // Check for duplicates after a short delay
            clearTimeout(duplicateCheckTimeout);
            duplicateCheckTimeout = setTimeout(() => {
                checkForDuplicates();
            }, 500);
        });

        nameInput.addEventListener('input', function() {
            clearError('nameError');
        });
    }

    // Real-time validation for area
    if (areaSelect) {
        areaSelect.addEventListener('change', function() {
            clearError('areaError');
        });
    }

    // Real-time validation for type
    if (typeSelect) {
        typeSelect.addEventListener('change', function() {
            clearError('typeError');
        });
    }

    // Real-time validation for price
    if (priceSelect) {
        priceSelect.addEventListener('change', function() {
            clearError('priceError');
        });
    }
}

function validateName() {
    const nameInput = document.getElementById('restaurantName');
    const nameError = document.getElementById('nameError');
    
    if (!nameInput.value.trim()) {
        nameError.textContent = 'Please enter a restaurant name';
        return false;
    }
    
    if (nameInput.value.trim().length < 2) {
        nameError.textContent = 'Restaurant name must be at least 2 characters';
        return false;
    }
    
    nameError.textContent = '';
    return true;
}

function validateArea() {
    const areaSelect = document.getElementById('area');
    const areaError = document.getElementById('areaError');

    if (!areaSelect.value) {
        areaError.textContent = 'Please select a location';
        return false;
    }

    areaError.textContent = '';
    return true;
}

function validateType() {
    const typeSelect = document.getElementById('type');
    const typeError = document.getElementById('typeError');

    if (!typeSelect.value) {
        typeError.textContent = 'Please select a restaurant type';
        return false;
    }

    typeError.textContent = '';
    return true;
}

function validatePrice() {
    const priceSelect = document.getElementById('price');
    const priceError = document.getElementById('priceError');

    if (!priceSelect.value) {
        priceError.textContent = 'Please select a price range';
        return false;
    }

    priceError.textContent = '';
    return true;
}

function validateTime() {
    const timeCheckboxes = document.querySelectorAll('input[name="time"]:checked');
    const timeError = document.getElementById('timeError');

    if (timeCheckboxes.length === 0) {
        timeError.textContent = 'Please select at least one meal time';
        return false;
    }

    timeError.textContent = '';
    return true;
}

/* ==================== DUPLICATE DETECTION ==================== */
let duplicateCheckInProgress = false;
let userConfirmedDifferent = false;

async function checkForDuplicates() {
    const nameInput = document.getElementById('restaurantName');
    const name = nameInput.value.trim();

    // Skip if name too short or already checking
    if (name.length < 3 || duplicateCheckInProgress) {
        return;
    }

    duplicateCheckInProgress = true;

    try {
        // Search for similar restaurant names
        const restaurants = await db.collection('restaurants')
            .where('live', '==', true)
            .get();

        const similarRestaurants = [];
        const nameLower = name.toLowerCase();

        restaurants.forEach((doc) => {
            const restaurant = doc.data();
            const restaurantNameLower = restaurant.name.toLowerCase();

            // Check for similarity (contains, starts with, or very similar)
            if (restaurantNameLower.includes(nameLower) ||
                nameLower.includes(restaurantNameLower) ||
                levenshteinDistance(nameLower, restaurantNameLower) <= 3) {
                similarRestaurants.push(restaurant);
            }
        });

        if (similarRestaurants.length > 0 && !userConfirmedDifferent) {
            showDuplicateModal(similarRestaurants);
        }
    } catch (error) {
        console.error('Error checking for duplicates:', error);
    } finally {
        duplicateCheckInProgress = false;
    }
}

// Calculate Levenshtein distance for fuzzy matching
function levenshteinDistance(str1, str2) {
    const matrix = [];

    for (let i = 0; i <= str2.length; i++) {
        matrix[i] = [i];
    }

    for (let j = 0; j <= str1.length; j++) {
        matrix[0][j] = j;
    }

    for (let i = 1; i <= str2.length; i++) {
        for (let j = 1; j <= str1.length; j++) {
            if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j] + 1
                );
            }
        }
    }

    return matrix[str2.length][str1.length];
}

function showDuplicateModal(similarRestaurants) {
    // Remove existing modal if any
    const existingModal = document.getElementById('duplicateModal');
    if (existingModal) {
        existingModal.remove();
    }

    // Create modal
    const modal = document.createElement('div');
    modal.id = 'duplicateModal';
    modal.className = 'duplicate-modal-overlay';

    const restaurantsList = similarRestaurants.map(r =>
        `<li><strong>${r.name}</strong> - ${r.location}</li>`
    ).join('');

    modal.innerHTML = `
        <div class="duplicate-modal">
            <h3>Similar Restaurant Found</h3>
            <p>We found a restaurant with a similar name in our database:</p>
            <ul class="duplicate-list">
                ${restaurantsList}
            </ul>
            <p class="duplicate-question">Is this the same restaurant you're trying to add?</p>
            <div class="duplicate-actions">
                <button class="btn btn-primary" id="duplicateYes">Yes, it's the same</button>
                <button class="btn btn-secondary" id="duplicateNo">No, different restaurant</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Handle button clicks
    document.getElementById('duplicateYes').addEventListener('click', function() {
        // Clear the form and show message
        document.getElementById('restaurantName').value = '';
        modal.remove();
        alert('This restaurant is already in our database! Feel free to search for it in the Explore section.');
        userConfirmedDifferent = false;
    });

    document.getElementById('duplicateNo').addEventListener('click', function() {
        // User confirmed it's different, don't check again for this name
        userConfirmedDifferent = true;
        modal.remove();
    });
}

/* ==================== CHARACTER COUNTER ==================== */
function setupCharacterCounter() {
    const commentsTextarea = document.getElementById('comments');
    const charCount = document.getElementById('charCount');
    const maxLength = 500;

    if (commentsTextarea && charCount) {
        commentsTextarea.addEventListener('input', function() {
            const currentLength = this.value.length;
            charCount.textContent = `${currentLength} / ${maxLength}`;
            
            // Add warning color if approaching limit
            if (currentLength > maxLength * 0.9) {
                charCount.style.color = '#ff002f';
            } else {
                charCount.style.color = '#30302f';
            }
        });

        // Set max length attribute
        commentsTextarea.setAttribute('maxlength', maxLength);
    }
}

/* ==================== FORM SUBMISSION ==================== */
function setupFormSubmission() {
    const form = document.getElementById('suggestionForm');
    
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            handleFormSubmit();
        });
    }
}

function handleFormSubmit() {
    // Clear any previous errors
    clearError('nameError');
    clearError('areaError');
    clearError('typeError');
    clearError('priceError');
    clearError('timeError');

    // Validate all fields
    const isNameValid = validateName();
    const isAreaValid = validateArea();
    const isTypeValid = validateType();
    const isPriceValid = validatePrice();
    const isTimeValid = validateTime();

    if (!isNameValid || !isAreaValid || !isTypeValid || !isPriceValid || !isTimeValid) {
        return;
    }

    // Get form values
    const name = document.getElementById('restaurantName').value.trim();
    const area = document.getElementById('area').value;
    const type = document.getElementById('type').value;
    const price = document.getElementById('price').value;
    const comments = document.getElementById('comments').value.trim();

    // Get selected meal times
    const timeCheckboxes = document.querySelectorAll('input[name="time"]:checked');
    const times = Array.from(timeCheckboxes).map(cb => cb.value);

    // Disable submit button to prevent double submission
    const submitBtn = document.getElementById('submitBtn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';

    // Get current user
    const user = currentUser;
    if (!user) {
        alert('You must be logged in to submit a suggestion. Please log in or sign up first.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Suggestion';
        window.location.href = 'login.html';
        return;
    }

    // Create suggestion object
    const suggestion = {
        name: name,
        area: area,
        type: type,
        price: price,
        time: times,
        comments: comments || '',
        submittedAt: firebase.firestore.FieldValue.serverTimestamp(),
        submittedBy: user.uid,
        submittedByEmail: user.email,
        status: 'pending' // For backend tracking
    };

    // Submit to Firestore 'suggestions' collection
    db.collection('suggestions')
        .add(suggestion)
        .then((docRef) => {
            console.log('Suggestion submitted with ID:', docRef.id);
            showSuccessMessage();
            resetForm();
        })
        .catch((error) => {
            console.error('Error submitting suggestion:', error);
            let errorMessage = 'Error submitting suggestion. ';

            if (error.code === 'permission-denied') {
                errorMessage += 'You don\'t have permission to submit suggestions. Please contact the administrator.';
            } else if (error.code === 'unavailable') {
                errorMessage += 'Unable to connect to the server. Please check your internet connection and try again.';
            } else {
                errorMessage += error.message || 'Please try again.';
            }

            alert(errorMessage);

            // Re-enable submit button
            submitBtn.disabled = false;
            submitBtn.textContent = 'Submit Suggestion';
        });
}

/* ==================== SUCCESS & RESET ==================== */
function showSuccessMessage() {
    const form = document.getElementById('suggestionForm');
    const successMessage = document.getElementById('successMessage');
    
    if (form && successMessage) {
        form.style.display = 'none';
        successMessage.style.display = 'block';
        
        // Scroll to success message
        successMessage.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

function resetForm() {
    const form = document.getElementById('suggestionForm');
    const submitBtn = document.getElementById('submitBtn');
    const charCount = document.getElementById('charCount');
    
    if (form) {
        form.reset();
    }
    
    if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Suggestion';
    }
    
    if (charCount) {
        charCount.textContent = '0 / 500';
        charCount.style.color = '#30302f';
    }
    
    clearError('nameError');
    clearError('areaError');
}

function setupAddAnotherButton() {
    const addAnotherBtn = document.getElementById('addAnother');

    if (addAnotherBtn) {
        addAnotherBtn.addEventListener('click', function() {
            const form = document.getElementById('suggestionForm');
            const successMessage = document.getElementById('successMessage');

            if (form && successMessage) {
                successMessage.style.display = 'none';
                form.style.display = 'block';

                // Scroll to form
                form.scrollIntoView({ behavior: 'smooth', block: 'start' });

                // Focus on first input
                document.getElementById('restaurantName').focus();
            }
        });
    }
}

/* ==================== ADMIN FUNCTIONALITY ==================== */

function checkAdminStatus() {
    auth.onAuthStateChanged(function(user) {
        if (user && user.uid === ADMIN_UID) {
            // User is admin, show admin panel
            const adminPanel = document.getElementById('adminPanel');
            if (adminPanel) {
                adminPanel.style.display = 'block';
                setupAdminFunctions();
                loadPendingSuggestions();
            }
        }
    });
}

function setupAdminFunctions() {
    // Setup admin direct add form
    const adminAddForm = document.getElementById('adminAddForm');
    if (adminAddForm) {
        adminAddForm.addEventListener('submit', handleAdminAdd);
    }

    // Setup admin add another button
    const adminAddAnotherBtn = document.getElementById('adminAddAnother');
    if (adminAddAnotherBtn) {
        adminAddAnotherBtn.addEventListener('click', function() {
            document.getElementById('adminAddForm').style.display = 'block';
            document.getElementById('adminSuccessMessage').style.display = 'none';
            document.getElementById('adminAddForm').reset();
            document.getElementById('adminAddForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    }
}

function handleAdminAdd(e) {
    e.preventDefault();

    // Check if user is logged in
    if (!currentUser) {
        alert('You must be logged in to add restaurants.');
        return;
    }

    // Get form values
    const name = document.getElementById('adminName').value.trim();
    const address = document.getElementById('adminAddress').value.trim();
    const location = document.getElementById('adminLocation').value;
    const type = document.getElementById('adminType').value;
    const price = document.getElementById('adminPrice').value;

    // Get selected meal times
    const timeCheckboxes = document.querySelectorAll('input[name="adminTime"]:checked');
    const times = Array.from(timeCheckboxes).map(cb => cb.value);

    // Validate times
    if (times.length === 0) {
        document.getElementById('adminTimeError').textContent = 'Please select at least one meal time';
        return;
    }

    // Clear time error
    document.getElementById('adminTimeError').textContent = '';

    // Disable submit button
    const submitBtn = document.getElementById('adminAddBtn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Adding...';

    // Create restaurant object
    const restaurant = {
        name: name,
        address: address,
        location: location,
        type: type,
        price: price,
        time: times,
        live: true,
        addedAt: firebase.firestore.FieldValue.serverTimestamp(),
        addedBy: currentUser.uid
    };

    console.log('Attempting to add restaurant:', restaurant);

    // Add directly to restaurants collection
    db.collection('restaurants')
        .add(restaurant)
        .then((docRef) => {
            console.log('Restaurant added with ID:', docRef.id);

            // Show success message
            document.getElementById('adminAddForm').style.display = 'none';
            document.getElementById('adminSuccessMessage').style.display = 'block';
            document.getElementById('adminSuccessMessage').scrollIntoView({ behavior: 'smooth', block: 'center' });

            // Reset form
            document.getElementById('adminAddForm').reset();
            submitBtn.disabled = false;
            submitBtn.textContent = 'Add Restaurant to Database';
        })
        .catch((error) => {
            console.error('Error adding restaurant:', error);
            console.error('Error code:', error.code);
            console.error('Error message:', error.message);

            let errorMessage = 'Error adding restaurant: ';

            if (error.code === 'permission-denied') {
                errorMessage += 'Permission denied. You need to update your Firestore security rules.\n\n';
                errorMessage += 'Go to Firebase Console → Firestore Database → Rules and update them to allow admin access.\n\n';
                errorMessage += 'Check the browser console (F12) for the security rules you need to add.';

                console.error('=== FIRESTORE SECURITY RULES NEEDED ===');
                console.error('Go to: https://console.firebase.google.com/project/eat-local-9e1fc/firestore/rules');
                console.error('Add these rules:');
                console.error(`
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null && request.auth.uid == '${ADMIN_UID}';
    }

    match /suggestions/{suggestionId} {
      allow create: if request.auth != null;
      allow read, update: if isAdmin();
    }

    match /restaurants/{restaurantId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
                `);
            } else if (error.code === 'unavailable') {
                errorMessage += 'Unable to connect to Firebase. Please check your internet connection.';
            } else {
                errorMessage += error.message || 'Unknown error. Check the browser console (F12) for details.';
            }

            alert(errorMessage);
            submitBtn.disabled = false;
            submitBtn.textContent = 'Add Restaurant to Database';
        });
}

function loadPendingSuggestions() {
    const loadingEl = document.getElementById('suggestionsLoading');
    const listEl = document.getElementById('suggestionsList');
    const noSuggestionsEl = document.getElementById('noSuggestions');

    // Show loading
    if (loadingEl) loadingEl.style.display = 'block';
    if (listEl) listEl.innerHTML = '';
    if (noSuggestionsEl) noSuggestionsEl.style.display = 'none';

    // Load pending suggestions
    db.collection('suggestions')
        .where('status', '==', 'pending')
        .get()
        .then((querySnapshot) => {
            if (loadingEl) loadingEl.style.display = 'none';

            if (querySnapshot.empty) {
                if (noSuggestionsEl) noSuggestionsEl.style.display = 'block';
                return;
            }

            querySnapshot.forEach((doc) => {
                const suggestion = doc.data();
                const suggestionCard = createSuggestionCard(doc.id, suggestion);
                if (listEl) listEl.appendChild(suggestionCard);
            });
        })
        .catch((error) => {
            console.error('Error loading suggestions:', error);
            if (loadingEl) loadingEl.innerHTML = '<p style="color: #ff002f;">Error loading suggestions: ' + error.message + '</p>';
        });
}

function createSuggestionCard(id, suggestion) {
    const card = document.createElement('div');
    card.className = 'suggestion-card';
    card.id = 'suggestion-' + id;

    const submittedDate = suggestion.submittedAt ?
        new Date(suggestion.submittedAt.toDate()).toLocaleDateString() : 'Unknown';

    // Format time array as string
    const timeStr = suggestion.time && suggestion.time.length > 0 ?
        suggestion.time.map(t => t.charAt(0).toUpperCase() + t.slice(1)).join(', ') :
        'Not specified';

    card.innerHTML = `
        <h4>${suggestion.name}</h4>
        <div class="suggestion-details">
            <p><strong>Location:</strong> ${suggestion.area}</p>
            ${suggestion.type ? `<p><strong>Type:</strong> ${suggestion.type.charAt(0).toUpperCase() + suggestion.type.slice(1)}</p>` : ''}
            ${suggestion.price ? `<p><strong>Price:</strong> ${suggestion.price}</p>` : ''}
            ${suggestion.time ? `<p><strong>Meal Times:</strong> ${timeStr}</p>` : ''}
            ${suggestion.comments ? `<p><strong>Comments:</strong> ${suggestion.comments}</p>` : ''}
        </div>
        <div class="suggestion-meta">
            Submitted by: ${suggestion.submittedByEmail || 'Unknown'} on ${submittedDate}
        </div>
        <div class="suggestion-actions">
            <button class="btn-approve" onclick="showApprovalForm('${id}', ${JSON.stringify(suggestion).replace(/'/g, "\\'")} )">
                Approve & Add Details
            </button>
            <button class="btn-reject" onclick="rejectSuggestion('${id}')">
                Reject
            </button>
        </div>
        <div id="approval-form-${id}" class="approval-form" style="display: none;"></div>
    `;

    return card;
}

function showApprovalForm(id, name, area) {
    const formContainer = document.getElementById('approval-form-' + id);

    formContainer.innerHTML = `
        <h5 style="margin-bottom: 1rem;">Add Restaurant Details</h5>
        <form id="approve-form-${id}" onsubmit="approveSuggestion(event, '${id}')">
            <div class="form-group">
                <label for="approve-address-${id}">Address *</label>
                <input type="text" id="approve-address-${id}" required placeholder="Full street address">
            </div>

            <div class="form-group">
                <label for="approve-type-${id}">Type *</label>
                <select id="approve-type-${id}" required>
                    <option value="">Select type</option>
                    <option value="meat">Meat</option>
                    <option value="dairy">Dairy</option>
                    <option value="parve">Parve</option>
                </select>
            </div>

            <div class="form-group">
                <label for="approve-price-${id}">Price Range *</label>
                <select id="approve-price-${id}" required>
                    <option value="">Select price range</option>
                    <option value="$">$ - Casual</option>
                    <option value="$$">$$ - Nice</option>
                    <option value="$$$">$$$ - Fancy</option>
                </select>
            </div>

            <div class="form-group">
                <label>Meal Times * (Select all that apply)</label>
                <div class="checkbox-group">
                    <label class="checkbox-label">
                        <input type="checkbox" name="approve-time-${id}" value="breakfast"> Breakfast
                    </label>
                    <label class="checkbox-label">
                        <input type="checkbox" name="approve-time-${id}" value="lunch"> Lunch
                    </label>
                    <label class="checkbox-label">
                        <input type="checkbox" name="approve-time-${id}" value="dinner"> Dinner
                    </label>
                </div>
                <span class="error-message" id="approve-time-error-${id}"></span>
            </div>

            <div style="display: flex; gap: 1rem; margin-top: 1rem;">
                <button type="submit" class="btn btn-primary">Confirm & Add</button>
                <button type="button" class="btn btn-secondary" onclick="hideApprovalForm('${id}')">Cancel</button>
            </div>
        </form>
    `;

    formContainer.style.display = 'block';
}

function hideApprovalForm(id) {
    const formContainer = document.getElementById('approval-form-' + id);
    if (formContainer) {
        formContainer.style.display = 'none';
    }
}

function approveSuggestion(event, id) {
    event.preventDefault();

    // Get form values
    const address = document.getElementById('approve-address-' + id).value.trim();
    const type = document.getElementById('approve-type-' + id).value;
    const price = document.getElementById('approve-price-' + id).value;

    // Get selected meal times
    const timeCheckboxes = document.querySelectorAll(`input[name="approve-time-${id}"]:checked`);
    const times = Array.from(timeCheckboxes).map(cb => cb.value);

    // Validate times
    if (times.length === 0) {
        const errorEl = document.getElementById('approve-time-error-' + id);
        if (errorEl) {
            errorEl.textContent = 'Please select at least one meal time';
        }
        return;
    }

    // Get original suggestion data
    db.collection('suggestions').doc(id).get()
        .then((doc) => {
            if (!doc.exists) {
                alert('Suggestion not found');
                return;
            }

            const suggestion = doc.data();

            // Create restaurant object
            const restaurant = {
                name: suggestion.name,
                address: address,
                location: suggestion.area,
                type: type,
                price: price,
                time: times,
                live: true,
                addedAt: firebase.firestore.FieldValue.serverTimestamp(),
                addedBy: currentUser.uid,
                originalSuggestion: {
                    id: id,
                    submittedBy: suggestion.submittedBy,
                    comments: suggestion.comments
                }
            };

            // Add to restaurants collection
            return db.collection('restaurants').add(restaurant)
                .then(() => {
                    // Update suggestion status
                    return db.collection('suggestions').doc(id).set({
                        status: 'approved',
                        approvedAt: firebase.firestore.FieldValue.serverTimestamp(),
                        approvedBy: currentUser.uid
                    }, { merge: true });
                });
        })
        .then(() => {
            // Remove card from UI
            const card = document.getElementById('suggestion-' + id);
            if (card) {
                card.remove();
            }

            // Check if there are any suggestions left
            const listEl = document.getElementById('suggestionsList');
            if (listEl && listEl.children.length === 0) {
                const noSuggestionsEl = document.getElementById('noSuggestions');
                if (noSuggestionsEl) {
                    noSuggestionsEl.style.display = 'block';
                }
            }

            alert('Restaurant added successfully!');
        })
        .catch((error) => {
            console.error('Error approving suggestion:', error);
            alert('Error approving suggestion: ' + error.message);
        });
}

function rejectSuggestion(id) {
    if (!confirm('Are you sure you want to reject this suggestion?')) {
        return;
    }

    db.collection('suggestions').doc(id).set({
        status: 'rejected',
        rejectedAt: firebase.firestore.FieldValue.serverTimestamp(),
        rejectedBy: currentUser.uid
    }, { merge: true })
    .then(() => {
        // Remove card from UI
        const card = document.getElementById('suggestion-' + id);
        if (card) {
            card.remove();
        }

        // Check if there are any suggestions left
        const listEl = document.getElementById('suggestionsList');
        if (listEl && listEl.children.length === 0) {
            const noSuggestionsEl = document.getElementById('noSuggestions');
            if (noSuggestionsEl) {
                noSuggestionsEl.style.display = 'block';
            }
        }
    })
    .catch((error) => {
        console.error('Error rejecting suggestion:', error);
        alert('Error rejecting suggestion: ' + error.message);
    });
}

// Make functions globally available for onclick handlers
window.showApprovalForm = showApprovalForm;
window.hideApprovalForm = hideApprovalForm;
window.approveSuggestion = approveSuggestion;
window.rejectSuggestion = rejectSuggestion;
