// js/firebase-config.js

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// REPLACE THE VALUES BELOW WITH YOUR KEYS FROM FIREBASE CONSOLE
 const firebaseConfig = {
    apiKey: "AIzaSyAGNCyQ-RmAIcaHcPykoRZazTnJxtVcx1c",
    authDomain: "booksphere-d4cba.firebaseapp.com",
    projectId: "booksphere-d4cba",
    storageBucket: "booksphere-d4cba.firebasestorage.app",
    messagingSenderId: "44320883658",
    appId: "1:44320883658:web:73f29804b6e44907ed8533",
    measurementId: "G-SMLFSSGD8K"
  }

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);  // <--- This line creates 'auth'

// CRITICAL LINE: This makes 'db' and 'auth' available to other files
export { db, auth };