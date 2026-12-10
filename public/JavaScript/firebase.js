/*
======================================
FIREBASE CONFIGURATION
======================================
This file initializes Firebase services using the modular SDK (v12).
It also provides wrapper functions for compatibility with existing code.
======================================
*/

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import {
    getFirestore,
    enableIndexedDbPersistence,
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc,
    updateDoc,
    addDoc,
    deleteDoc,
    query,
    where,
    serverTimestamp,
    documentId
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-analytics.js";

// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyB8Mp0HtcmQFMRX2jrlx16e4CpQGR8fxMA",
    authDomain: "eat-local-9e1fc.firebaseapp.com",
    projectId: "eat-local-9e1fc",
    storageBucket: "eat-local-9e1fc.firebasestorage.app",
    messagingSenderId: "985358580992",
    appId: "1:985358580992:web:fd5f9fd5cf9c4eb10847e5",
    measurementId: "G-HKV5NXVCHB"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const authInstance = getAuth(app);
const dbInstance = getFirestore(app);
const analytics = getAnalytics(app);

// Create compatibility wrapper for Auth
const auth = {
    onAuthStateChanged: (callback) => onAuthStateChanged(authInstance, callback),
    signInWithEmailAndPassword: (email, password) => signInWithEmailAndPassword(authInstance, email, password),
    createUserWithEmailAndPassword: (email, password) => createUserWithEmailAndPassword(authInstance, email, password),
    signOut: () => signOut(authInstance)
};

// Create compatibility wrapper for Firestore
const db = {
    collection: (collectionPath) => ({
        get: async () => {
            const colRef = collection(dbInstance, collectionPath);
            return getDocs(colRef);
        },
        add: (data) => {
            const colRef = collection(dbInstance, collectionPath);
            return addDoc(colRef, data);
        },
        where: (field, operator, value) => {
            const colRef = collection(dbInstance, collectionPath);
            let q;
            if (field === 'documentId' || field.constructor.name === 'FieldPath') {
                q = query(colRef, where(documentId(), operator, value));
            } else {
                q = query(colRef, where(field, operator, value));
            }

            return {
                get: () => getDocs(q),
                where: (field2, operator2, value2) => {
                    let q2;
                    if (field2 === 'documentId' || field2.constructor.name === 'FieldPath') {
                        q2 = query(q, where(documentId(), operator2, value2));
                    } else {
                        q2 = query(q, where(field2, operator2, value2));
                    }

                    return {
                        get: () => getDocs(q2),
                        where: (field3, operator3, value3) => {
                            let q3;
                            if (field3 === 'documentId' || field3.constructor.name === 'FieldPath') {
                                q3 = query(q2, where(documentId(), operator3, value3));
                            } else {
                                q3 = query(q2, where(field3, operator3, value3));
                            }
                            return {
                                get: () => getDocs(q3)
                            };
                        }
                    };
                }
            };
        },
        doc: (docPath) => ({
            get: () => {
                const docRef = doc(dbInstance, collectionPath, docPath);
                return getDoc(docRef);
            },
            set: (data, options) => {
                const docRef = doc(dbInstance, collectionPath, docPath);
                return options ? setDoc(docRef, data, options) : setDoc(docRef, data);
            },
            update: (data) => {
                const docRef = doc(dbInstance, collectionPath, docPath);
                return updateDoc(docRef, data);
            },
            delete: () => {
                const docRef = doc(dbInstance, collectionPath, docPath);
                return deleteDoc(docRef);
            },
            collection: (subCollectionPath) => ({
                get: () => {
                    const colRef = collection(dbInstance, collectionPath, docPath, subCollectionPath);
                    return getDocs(colRef);
                },
                doc: (subDocPath) => ({
                    get: () => {
                        const docRef = doc(dbInstance, collectionPath, docPath, subCollectionPath, subDocPath);
                        return getDoc(docRef);
                    },
                    set: (data) => {
                        const docRef = doc(dbInstance, collectionPath, docPath, subCollectionPath, subDocPath);
                        return setDoc(docRef, data);
                    },
                    delete: () => {
                        const docRef = doc(dbInstance, collectionPath, docPath, subCollectionPath, subDocPath);
                        return deleteDoc(docRef);
                    }
                })
            })
        })
    })
};

// Create firebase namespace for compatibility
const firebase = {
    firestore: {
        FieldValue: {
            serverTimestamp: () => serverTimestamp()
        },
        FieldPath: {
            documentId: () => documentId()
        }
    }
};

// Export for use in other files
window.auth = auth;
window.db = db;
window.firebase = firebase;
window.app = app;
window.analytics = analytics;

// Optional: Enable offline persistence for better mobile experience
enableIndexedDbPersistence(dbInstance)
    .catch((err) => {
        if (err.code === 'failed-precondition') {
            // Multiple tabs open, persistence can only be enabled in one tab at a time
            console.warn('Persistence failed: Multiple tabs open');
        } else if (err.code === 'unimplemented') {
            // The current browser doesn't support persistence
            console.warn('Persistence not supported by browser');
        }
    });

console.log('Firebase initialized successfully');
