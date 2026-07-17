import { auth, db } from './firebase-config.js';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const loginForm = document.getElementById('loginForm');
const showSignup = document.getElementById('showSignup');
const googleSignIn = document.getElementById('googleSignIn');

let isSignup = false;

showSignup.addEventListener('click', (e) => {
  e.preventDefault();
  isSignup = !isSignup;
  document.querySelector('.login-title').textContent = isSignup ? 'Create Account' : 'Welcome to CampusFlow';
  document.querySelector('.login-subtitle').textContent = isSignup ? 'Join CampusFlow today' : 'Sign in to access your student portal';
  showSignup.textContent = isSignup ? 'Already have an account? Sign in' : 'Don\'t have an account? Sign up';
  document.querySelector('#loginForm button[type="submit"]').textContent = isSignup ? 'Create Account' : 'Sign In';
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  
  try {
    if (isSignup) {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, "users", userCredential.user.uid), {
        email: email,
        createdAt: new Date().toISOString(),
        role: 'student'
      });
      showToast('Account created successfully!', 'success');
    } else {
      await signInWithEmailAndPassword(auth, email, password);
      showToast('Welcome back!', 'success');
    }
  } catch (error) {
    showToast(error.message, 'error');
  }
});

googleSignIn.addEventListener('click', async () => {
  try {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    
    const docRef = doc(db, "users", user.uid);
    const docSnap = await getDoc(docRef);
    
    if (!docSnap.exists()) {
      await setDoc(docRef, {
        email: user.email,
        displayName: user.displayName,
        createdAt: new Date().toISOString(),
        role: 'student'
      });
    }
    
    showToast('Signed in with Google!', 'success');
  } catch (error) {
    showToast(error.message, 'error');
  }
});

onAuthStateChanged(auth, (user) => {
  if (user) {
    window.location.href = 'dashboard.html';
  }
});

function showToast(message, type = 'info') {
  const container = document.querySelector('.toast-container') || createToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      ${type === 'success' ? '<path d="M20 6L9 17l-5-5"/>' : type === 'error' ? '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>' : '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>'}
    </svg>
    <span>${message}</span>
  `;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function createToastContainer() {
  const container = document.createElement('div');
  container.className = 'toast-container';
  document.body.appendChild(container);
  return container;
}

export { showToast };
