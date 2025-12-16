/*
======================================
SETTINGS PAGE JAVASCRIPT
======================================
Handles:
- Profile settings display and editing
- Logout functionality
======================================
*/

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeSettingsPage();
});

/* ==================== INITIALIZATION ==================== */
async function initializeSettingsPage() {
    try {
        // Require authentication to view this page
        const user = await requireAuth();

        displayUserInfo(user);
        loadUserSettings(user.uid, user.email);
        setupSettingsSave();
        setupLogoutButton();
    } catch (error) {
        console.error('Authentication required');
        // User will be redirected by requireAuth()
    }
}

/* ==================== AUTHENTICATION ==================== */
function requireAuth() {
    return new Promise((resolve, reject) => {
        auth.onAuthStateChanged(function(user) {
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

/* ==================== USER INFO DISPLAY ==================== */
function displayUserInfo(user) {
    const userInfo = document.getElementById('userInfo');

    if (userInfo) {
        userInfo.innerHTML = `
            <p>Logged in as: <strong>${user.email}</strong></p>
        `;
    }
}

/* ==================== USER SETTINGS ==================== */
async function loadUserSettings(uid, email) {
    try {
        // Set email immediately from auth user object
        const profileEmail = document.getElementById('profileEmail');
        if (profileEmail) profileEmail.value = email || '';

        const userDoc = await db.collection('users').doc(uid).get();

        if (userDoc.exists) {
            const userData = userDoc.data();

            // Populate settings form
            const profileName = document.getElementById('profileName');
            const eatOutToggle = document.getElementById('eatOutToggle');

            if (profileName) profileName.value = userData.name || '';
            if (eatOutToggle) eatOutToggle.checked = userData.eatOut || false;
        }
    } catch (error) {
        console.error('Error loading user settings:', error);
    }
}

function setupSettingsSave() {
    const saveBtn = document.getElementById('saveSettingsBtn');

    if (saveBtn) {
        saveBtn.addEventListener('click', saveUserSettings);
    }
}

async function saveUserSettings() {
    if (!currentUser) {
        alert('You must be logged in to save settings');
        return;
    }

    const profileName = document.getElementById('profileName').value.trim();
    const eatOutToggle = document.getElementById('eatOutToggle').checked;
    const saveBtn = document.getElementById('saveSettingsBtn');
    const savedMsg = document.getElementById('settingsSaved');

    // Validation
    if (!profileName || profileName.length < 2) {
        alert('Please enter a valid name');
        return;
    }

    // Disable button during save
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';

    try {
        // Update user document
        await db.collection('users').doc(currentUser.uid).set({
            name: profileName,
            eatOut: eatOutToggle
        }, { merge: true });

        console.log('Settings saved successfully');

        // Show success message
        if (savedMsg) {
            savedMsg.style.display = 'block';
            setTimeout(() => {
                savedMsg.style.display = 'none';
            }, 3000);
        }

        // Re-enable button
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Settings';
    } catch (error) {
        console.error('Error saving settings:', error);
        alert('Error saving settings: ' + error.message);

        // Re-enable button
        saveBtn.disabled = false;
        saveBtn.textContent = 'Save Settings';
    }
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
                    console.error('Error logging out:', error);
                    alert('Error logging out: ' + error.message);
                });
        });
    }
}
