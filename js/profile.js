// js/profile.js - Profile Page
import {
    auth,
    db,
    collection,
    query,
    where,
    getDocs,
    updateDoc,
    getCurrentUser,
    requireAuth,
    updateProfile
} from './firebase.js';
import { showToast, showLoading, hideLoading } from './utils.js';

// Check authentication
requireAuth();

let userData = null;
let userStands = [];

// DOM elements
document.addEventListener('DOMContentLoaded', () => {
    loadProfile();
    setupProfileForm();
});

// Load profile
async function loadProfile() {
    const user = getCurrentUser();
    if (!user) return;
    
    showLoading('profile-content');
    
    try {
        // Load user data from Firestore
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('uid', '==', user.uid));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
            userData = snapshot.docs[0].data();
            renderProfile(userData);
        } else {
            // Fallback to auth data
            userData = {
                uid: user.uid,
                email: user.email,
                displayName: user.displayName || 'Unknown',
                photoURL: user.photoURL || ''
            };
            renderProfile(userData);
        }
        
        // Load user's stands
        await loadUserStands(user.uid);
        
    } catch (error) {
        console.error('Error loading profile:', error);
        showToast('Error loading profile', 'error');
    } finally {
        hideLoading('profile-content');
    }
}

// Render profile
function renderProfile(data) {
    const container = document.getElementById('profile-content');
    if (!container) return;
    
    const avatar = data.photoURL || '/api/placeholder/150/150';
    
    container.innerHTML = `
        <div style="text-align: center; padding: 2rem;">
            <img src="${avatar}" alt="Avatar" style="width: 150px; height: 150px; border-radius: 50%; border: 4px solid var(--primary-gold);">
            <h1 style="margin-top: 1rem; color: var(--primary-gold);">${data.displayName || 'User'}</h1>
            <p style="color: var(--text-gray);">${data.email || 'No email'}</p>
            <p style="color: var(--text-gray); font-size: 0.9rem;">
                Member since: ${data.createdAt ? new Date(data.createdAt).toLocaleDateString() : 'N/A'}
            </p>
        </div>
        
        <div style="padding: 2rem;">
            <h2 style="color: var(--primary-gold); margin-bottom: 1rem;">My Stands</h2>
            <div id="user-stands" class="card-grid"></div>
        </div>
        
        <div style="padding: 2rem;">
            <h2 style="color: var(--primary-gold); margin-bottom: 1rem;">Profile Settings</h2>
            <form id="profile-form" class="form-container" style="max-width: 600px;">
                <div class="form-group">
                    <label for="display-name">Display Name</label>
                    <input type="text" id="display-name" value="${data.displayName || ''}">
                </div>
                <div class="form-group">
                    <label for="bio">Bio</label>
                    <textarea id="bio" rows="4">${data.bio || ''}</textarea>
                </div>
                <button type="submit" class="btn btn-primary">Update Profile</button>
            </form>
        </div>
    `;
    
    // Render user's stands
    renderUserStands();
}

// Load user's stands
async function loadUserStands(uid) {
    try {
        const standsRef = collection(db, 'stands');
        const q = query(standsRef, where('ownerUID', '==', uid));
        const snapshot = await getDocs(q);
        
        userStands = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
        renderUserStands();
        
    } catch (error) {
        console.error('Error loading user stands:', error);
    }
}

// Render user's stands
function renderUserStands() {
    const container = document.getElementById('user-stands');
    if (!container) return;
    
    if (userStands.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 2rem; grid-column: 1 / -1;">
                <p style="color: var(--text-gray);">You haven't created any stands yet.</p>
                <a href="/create.html" class="btn btn-primary" style="margin-top: 1rem;">Create Your First Stand</a>
            </div>
        `;
        return;
    }
    
    container.innerHTML = '';
    userStands.forEach(stand => {
        const card = document.createElement('div');
        card.className = 'stand-card';
        card.innerHTML = `
            <img src="${stand.imageURL || '/api/placeholder/400/300'}" alt="${stand.name}" class="stand-card-image" loading="lazy">
            <div class="stand-card-content">
                <h3 class="stand-card-title">${stand.name}</h3>
                <p class="stand-card-user">👤 ${stand.user || 'Unknown'}</p>
                <span class="stand-card-rank">${stand.rank || 'N/A'}</span>
            </div>
        `;
        card.addEventListener('click', () => {
            window.location.href = `/stand.html?id=${stand.id}`;
        });
        container.appendChild(card);
    });
}

// Setup profile form
function setupProfileForm() {
    document.addEventListener('submit', async (e) => {
        const form = e.target.closest('#profile-form');
        if (form) {
            e.preventDefault();
            await updateProfileHandler(form);
        }
    });
}

// Update profile
async function updateProfileHandler(form) {
    const user = getCurrentUser();
    if (!user) {
        showToast('Please login first', 'error');
        return;
    }
    
    const displayName = document.getElementById('display-name')?.value;
    const bio = document.getElementById('bio')?.value;
    
    try {
        showLoading('profile-content');
        
        // Update auth profile
        if (displayName && displayName !== user.displayName) {
            await updateProfile(user, { displayName });
        }
        
        // Update Firestore
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('uid', '==', user.uid));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
            const docRef = snapshot.docs[0].ref;
            await updateDoc(docRef, {
                displayName: displayName || user.displayName,
                bio: bio || '',
                updatedAt: new Date().toISOString()
            });
        }
        
        showToast('Profile updated successfully!', 'success');
        loadProfile(); // Reload profile
        
    } catch (error) {
        console.error('Error updating profile:', error);
        showToast('Error updating profile', 'error');
    } finally {
        hideLoading('profile-content');
    }
}