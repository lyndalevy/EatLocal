/* 
======================================
LOGIN PAGE JAVASCRIPT
======================================
Handles:
- Login form submission
- Signup form submission
- Form switching
- Redirects after successful auth
====================================== 
*/

// Initialize login page when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeLoginPage();
    checkIfAlreadyLoggedIn();
});

/* ==================== INITIALIZATION ==================== */
function initializeLoginPage() {
    setupFormSwitching();
    setupLoginForm();
    setupSignupForm();
}

// Redirect if user is already logged in
function checkIfAlreadyLoggedIn() {
    auth.onAuthStateChanged(function(user) {
        if (user) {
            // User is already logged in, redirect to profile
            window.location.href = 'profile.html';
        }
    });
}

/* ==================== FORM SWITCHING ==================== */
function setupFormSwitching() {
    const showSignupLink = document.getElementById('showSignup');
    const showLoginLink = document.getElementById('showLogin');
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');

    if (showSignupLink && loginForm && signupForm) {
        showSignupLink.addEventListener('click', function(e) {
            e.preventDefault();
            loginForm.style.display = 'none';
            signupForm.style.display = 'block';
            clearError('loginError');
        });
    }

    if (showLoginLink && loginForm && signupForm) {
        showLoginLink.addEventListener('click', function(e) {
            e.preventDefault();
            signupForm.style.display = 'none';
            loginForm.style.display = 'block';
            clearError('signupError');
        });
    }
}

/* ==================== LOGIN FORM ==================== */
function setupLoginForm() {
    const loginFormElement = document.getElementById('loginFormElement');
    
    if (loginFormElement) {
        loginFormElement.addEventListener('submit', function(e) {
            e.preventDefault();
            handleLogin();
        });
    }
}

function handleLogin() {
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const loginBtn = document.getElementById('loginBtn');
    const loginError = document.getElementById('loginError');

    // Clear previous errors
    clearError('loginError');

    // Basic validation
    if (!email || !password) {
        showError('Please enter both email and password', 'loginError');
        return;
    }

    // Disable button during login
    loginBtn.disabled = true;
    loginBtn.textContent = 'Logging in...';

    // Firebase authentication
    auth.signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            console.log('Login successful:', userCredential.user.uid);
            // Redirect to profile page
            window.location.href = 'profile.html';
        })
        .catch((error) => {
            console.error('Login error:', error);
            
            // Display user-friendly error messages
            let errorMessage = 'Login failed. Please try again.';
            
            switch (error.code) {
                case 'auth/user-not-found':
                    errorMessage = 'No account found with this email.';
                    break;
                case 'auth/wrong-password':
                    errorMessage = 'Incorrect password. Please try again.';
                    break;
                case 'auth/invalid-email':
                    errorMessage = 'Invalid email address.';
                    break;
                case 'auth/user-disabled':
                    errorMessage = 'This account has been disabled.';
                    break;
                case 'auth/too-many-requests':
                    errorMessage = 'Too many failed attempts. Please try again later.';
                    break;
            }
            
            showError(errorMessage, 'loginError');
            
            // Re-enable button
            loginBtn.disabled = false;
            loginBtn.textContent = 'Log In';
        });
}

/* ==================== SIGNUP FORM ==================== */
function setupSignupForm() {
    const signupFormElement = document.getElementById('signupFormElement');
    
    if (signupFormElement) {
        signupFormElement.addEventListener('submit', function(e) {
            e.preventDefault();
            handleSignup();
        });
    }
}

function handleSignup() {
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;
    const passwordConfirm = document.getElementById('signupPasswordConfirm').value;
    const signupBtn = document.getElementById('signupBtn');

    // Clear previous errors
    clearError('signupError');

    // Validation
    if (!name || !email || !password || !passwordConfirm) {
        showError('Please fill in all fields', 'signupError');
        return;
    }

    if (name.length < 2) {
        showError('Please enter your name', 'signupError');
        return;
    }

    if (password.length < 6) {
        showError('Password must be at least 6 characters', 'signupError');
        return;
    }

    if (password !== passwordConfirm) {
        showError('Passwords do not match', 'signupError');
        return;
    }

    // Disable button during signup
    signupBtn.disabled = true;
    signupBtn.textContent = 'Creating Account...';

    // Firebase authentication - create new user
    auth.createUserWithEmailAndPassword(email, password)
        .then((userCredential) => {
            console.log('Signup successful:', userCredential.user.uid);

            // Create user document in Firestore with name and settings
            return db.collection('users').doc(userCredential.user.uid).set({
                name: name,
                email: email,
                eatOut: false, // Default to keeping kosher only
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        })
        .then(() => {
            // Redirect to profile page
            window.location.href = 'profile.html';
        })
        .catch((error) => {
            console.error('Signup error:', error);

            // Display user-friendly error messages
            let errorMessage = 'Signup failed. Please try again.';

            switch (error.code) {
                case 'auth/email-already-in-use':
                    errorMessage = 'An account with this email already exists.';
                    break;
                case 'auth/invalid-email':
                    errorMessage = 'Invalid email address.';
                    break;
                case 'auth/operation-not-allowed':
                    errorMessage = 'Email/password accounts are not enabled.';
                    break;
                case 'auth/weak-password':
                    errorMessage = 'Password is too weak. Please use a stronger password.';
                    break;
            }

            showError(errorMessage, 'signupError');

            // Re-enable button
            signupBtn.disabled = false;
            signupBtn.textContent = 'Sign Up';
        });
}
