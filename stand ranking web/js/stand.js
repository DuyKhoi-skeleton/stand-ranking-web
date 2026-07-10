// js/stand.js - Stand Detail Page
import {
    db,
    storage,
    auth,
    doc,
    getDoc,
    deleteDoc,
    updateDoc,
    ref,
    deleteObject,
    getCurrentUser,
    isAuthenticated,
    requireAuth
} from './firebase.js';
import { showToast, showLoading, hideLoading, formatDate, exportStandAsJSON, importJSON, downloadPNG, printStand } from './utils.js';
import { drawRadarChart } from './radar.js';

let standData = null;
let standId = null;
let isOwner = false;

// DOM elements
document.addEventListener('DOMContentLoaded', () => {
    // Get stand ID from URL
    const params = new URLSearchParams(window.location.search);
    standId = params.get('id');
    
    if (!standId) {
        showToast('No stand ID provided', 'error');
        window.location.href = '/database.html';
        return;
    }
    
    loadStand();
});

// Load stand data
async function loadStand() {
    showLoading('stand-detail');
    
    try {
        const docRef = doc(db, 'stands', standId);
        const snapshot = await getDoc(docRef);
        
        if (!snapshot.exists()) {
            showToast('Stand not found', 'error');
            window.location.href = '/database.html';
            return;
        }
        
        standData = { id: snapshot.id, ...snapshot.data() };
        
        // Check ownership
        const user = getCurrentUser();
        isOwner = user && standData.ownerUID === user.uid;
        
        renderStandDetail();
        setupActions();
        
    } catch (error) {
        console.error('Error loading stand:', error);
        showToast('Error loading stand', 'error');
    } finally {
        hideLoading('stand-detail');
    }
}

// Render stand detail
function renderStandDetail() {
    const container = document.getElementById('stand-detail');
    if (!container) return;
    
    const imageURL = standData.imageURL || '/api/placeholder/800/500';
    const iconURL = standData.iconURL || '/api/placeholder/200/200';
    
    container.innerHTML = `
        <div class="stand-detail-header">
            <div>
                <img src="${imageURL}" alt="${standData.name}" class="stand-detail-image">
                ${standData.iconURL ? `<img src="${standData.iconURL}" alt="Icon" style="width: 80px; height: 80px; border-radius: 50%; margin-top: 1rem;">` : ''}
            </div>
            <div class="stand-detail-info">
                <h1>${standData.name}</h1>
                <div class="stand-detail-meta">
                    <p><strong>User:</strong> ${standData.user || 'Unknown'}</p>
                    <p><strong>Type:</strong> ${standData.type || 'N/A'}</p>
                    <p><strong>Rank:</strong> <span class="badge badge-gold">${standData.rank || 'N/A'}</span></p>
                    ${standData.ownerName ? `<p><strong>Created by:</strong> ${standData.ownerName}</p>` : ''}
                    <p><strong>Created:</strong> ${formatDate(standData.createdAt)}</p>
                    ${standData.updatedAt ? `<p><strong>Updated:</strong> ${formatDate(standData.updatedAt)}</p>` : ''}
                </div>
            </div>
        </div>
        
        <div class="stand-detail-section">
            <h2>Stats</h2>
            <div id="radar-container" class="radar-container" style="max-width: 500px; margin: 0 auto;"></div>
        </div>
        
        ${standData.description ? `
            <div class="stand-detail-section">
                <h2>Description</h2>
                <p>${standData.description}</p>
            </div>
        ` : ''}
        
        ${standData.appearance ? `
            <div class="stand-detail-section">
                <h2>Appearance</h2>
                <p>${standData.appearance}</p>
            </div>
        ` : ''}
        
        ${standData.skill ? `
            <div class="stand-detail-section">
                <h2>Skills & Abilities</h2>
                <p>${standData.skill}</p>
            </div>
        ` : ''}
        
        ${standData.ultimate ? `
            <div class="stand-detail-section">
                <h2>Ultimate Ability</h2>
                <p>${standData.ultimate}</p>
            </div>
        ` : ''}
        
        ${standData.weakness ? `
            <div class="stand-detail-section">
                <h2>Weaknesses</h2>
                <p>${standData.weakness}</p>
            </div>
        ` : ''}
        
        ${standData.history ? `
            <div class="stand-detail-section">
                <h2>History</h2>
                <p>${standData.history}</p>
            </div>
        ` : ''}
        
        ${standData.review ? `
            <div class="stand-detail-section">
                <h2>Review</h2>
                <p>${standData.review}</p>
            </div>
        ` : ''}
        
        <div class="stand-detail-actions">
            ${isOwner ? `
                <a href="/create.html?edit=${standData.id}" class="btn btn-primary">✏️ Edit</a>
                <button class="btn btn-danger" onclick="deleteStand()">🗑️ Delete</button>
            ` : ''}
            <button class="btn btn-secondary" onclick="shareStand()">🔗 Share</button>
            <button class="btn btn-secondary" onclick="exportStand()">📤 Export JSON</button>
            <button class="btn btn-secondary" onclick="downloadPNG('stand-detail')">📥 Download PNG</button>
            <button class="btn btn-secondary" onclick="window.print()">🖨️ Print</button>
        </div>
        
        <!-- Comment section (optional) -->
        <div class="stand-detail-section" id="comments-section">
            <h2>Comments</h2>
            <p style="color: var(--text-gray);">Comments feature coming soon...</p>
        </div>
    `;
    
    // Draw radar chart
    if (standData.stats) {
        drawRadarChart('radar-container', standData.stats, 400);
    }
}

// Setup actions
function setupActions() {
    // Delete stand
    window.deleteStand = async function() {
        if (!confirm('Are you sure you want to delete this stand?')) return;
        
        try {
            showLoading('stand-detail');
            
            // Delete images from storage
            if (standData.imageURL) {
                const imageRef = ref(storage, standData.imageURL);
                await deleteObject(imageRef).catch(() => {});
            }
            if (standData.iconURL) {
                const iconRef = ref(storage, standData.iconURL);
                await deleteObject(iconRef).catch(() => {});
            }
            
            // Delete from Firestore
            await deleteDoc(doc(db, 'stands', standId));
            
            showToast('Stand deleted successfully', 'success');
            setTimeout(() => {
                window.location.href = '/database.html';
            }, 1500);
            
        } catch (error) {
            console.error('Error deleting stand:', error);
            showToast('Error deleting stand', 'error');
        } finally {
            hideLoading('stand-detail');
        }
    };
    
    // Share stand
    window.shareStand = function() {
        const url = `${window.location.origin}/stand.html?id=${standId}`;
        const shareData = {
            title: standData.name,
            text: `Check out ${standData.name} - a Stand from JoJo's Bizarre Adventure!`,
            url: url
        };
        
        if (navigator.share) {
            navigator.share(shareData).catch(() => {});
        } else {
            navigator.clipboard.writeText(url).then(() => {
                showToast('Link copied to clipboard!', 'success');
            }).catch(() => {
                // Fallback
                prompt('Copy this URL:', url);
            });
        }
    };
    
    // Export JSON
    window.exportStand = function() {
        if (standData) {
            exportStandAsJSON(standData);
            showToast('JSON exported successfully', 'success');
        }
    };
    
    // Import JSON (optional)
    window.importStand = function() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (file) {
                try {
                    const data = await importJSON(file);
                    // Update stand data
                    standData = { ...standData, ...data };
                    renderStandDetail();
                    // Save to Firestore
                    await updateDoc(doc(db, 'stands', standId), data);
                    showToast('Imported successfully', 'success');
                } catch (error) {
                    showToast('Error importing JSON', 'error');
                }
            }
        };
        input.click();
    };
}