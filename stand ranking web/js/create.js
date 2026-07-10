// js/create.js - Create Stand Page
import { 
    db, 
    storage, 
    auth,
    collection,
    addDoc,
    serverTimestamp,
    ref,
    uploadBytes,
    getDownloadURL,
    getCurrentUser,
    requireAuth
} from './firebase.js';
import { showToast, showLoading, hideLoading, validateStandData } from './utils.js';
import { drawRadarChart } from './radar.js';

// Check authentication
requireAuth();

// State
let standData = {
    name: '',
    user: '',
    type: '',
    rank: '',
    description: '',
    appearance: '',
    skill: '',
    ultimate: '',
    weakness: '',
    history: '',
    review: '',
    stats: {
        power: 3,
        speed: 3,
        range: 3,
        durability: 3,
        precision: 3,
        potential: 3
    },
    imageURL: '',
    iconURL: '',
    ownerUID: ''
};

let imageFile = null;
let iconFile = null;

// DOM elements
document.addEventListener('DOMContentLoaded', () => {
    // Initialize radar chart
    drawRadarChart('radar-chart', standData.stats);
    
    // Setup event listeners
    setupFormListeners();
    setupFileUploads();
    setupSliders();
    setupSubmit();
});

// Setup form listeners
function setupFormListeners() {
    const fields = ['name', 'user', 'type', 'rank', 'description', 'appearance', 'skill', 'ultimate', 'weakness', 'history', 'review'];
    
    fields.forEach(field => {
        const element = document.getElementById(field);
        if (element) {
            element.addEventListener('input', (e) => {
                standData[field] = e.target.value;
            });
        }
    });
}

// Setup sliders
function setupSliders() {
    const stats = ['power', 'speed', 'range', 'durability', 'precision', 'potential'];
    
    stats.forEach(stat => {
        const slider = document.getElementById(`stat-${stat}`);
        const value = document.getElementById(`stat-${stat}-value`);
        
        if (slider && value) {
            slider.addEventListener('input', (e) => {
                const val = parseInt(e.target.value);
                standData.stats[stat] = val;
                value.textContent = val;
                // Update radar chart
                drawRadarChart('radar-chart', standData.stats);
            });
        }
    });
}

// Setup file uploads
function setupFileUploads() {
    const imageUpload = document.getElementById('image-upload');
    const iconUpload = document.getElementById('icon-upload');
    
    if (imageUpload) {
        imageUpload.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                imageFile = file;
                // Preview image
                const reader = new FileReader();
                reader.onload = (event) => {
                    const preview = document.getElementById('image-preview');
                    if (preview) {
                        preview.src = event.target.result;
                        preview.style.display = 'block';
                    }
                };
                reader.readAsDataURL(file);
            }
        });
    }
    
    if (iconUpload) {
        iconUpload.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                iconFile = file;
                // Preview icon
                const reader = new FileReader();
                reader.onload = (event) => {
                    const preview = document.getElementById('icon-preview');
                    if (preview) {
                        preview.src = event.target.result;
                        preview.style.display = 'block';
                    }
                };
                reader.readAsDataURL(file);
            }
        });
    }
}

// Setup submit
function setupSubmit() {
    const submitBtn = document.getElementById('submit-stand');
    if (submitBtn) {
        submitBtn.addEventListener('click', submitStand);
    }
}

// Submit stand
async function submitStand() {
    const user = getCurrentUser();
    if (!user) {
        showToast('Please login first', 'error');
        window.location.href = '/login.html';
        return;
    }
    
    // Validate data
    const validation = validateStandData(standData);
    if (!validation.valid) {
        validation.errors.forEach(error => showToast(error, 'error'));
        return;
    }
    
    showLoading('submit-btn');
    
    try {
        // Upload images
        let imageURL = '';
        let iconURL = '';
        
        if (imageFile) {
            const imageRef = ref(storage, `stands/${Date.now()}_${imageFile.name}`);
            await uploadBytes(imageRef, imageFile);
            imageURL = await getDownloadURL(imageRef);
        }
        
        if (iconFile) {
            const iconRef = ref(storage, `stands/icons/${Date.now()}_${iconFile.name}`);
            await uploadBytes(iconRef, iconFile);
            iconURL = await getDownloadURL(iconRef);
        }
        
        // Prepare stand data
        const standDoc = {
            ...standData,
            imageURL,
            iconURL,
            ownerUID: user.uid,
            ownerEmail: user.email,
            ownerName: user.displayName || 'Unknown',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        };
        
        // Save to Firestore
        const docRef = await addDoc(collection(db, 'stands'), standDoc);
        
        showToast('Stand created successfully!', 'success');
        
        // Redirect to stand detail
        setTimeout(() => {
            window.location.href = `/stand.html?id=${docRef.id}`;
        }, 1500);
        
    } catch (error) {
        console.error('Error creating stand:', error);
        showToast('Error creating stand: ' + error.message, 'error');
    } finally {
        hideLoading('submit-btn');
    }
}

// Auto save
let autoSaveTimer;
export function autoSave() {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
        // Save to localStorage
        try {
            localStorage.setItem('stand_draft', JSON.stringify(standData));
        } catch (error) {
            console.error('Auto save error:', error);
        }
    }, 2000);
}

// Load draft
export function loadDraft() {
    try {
        const draft = localStorage.getItem('stand_draft');
        if (draft) {
            const data = JSON.parse(draft);
            standData = { ...standData, ...data };
            // Update form fields
            Object.keys(data).forEach(key => {
                const element = document.getElementById(key);
                if (element && element.value !== undefined) {
                    element.value = data[key];
                }
            });
            // Update stats
            if (data.stats) {
                Object.keys(data.stats).forEach(stat => {
                    const slider = document.getElementById(`stat-${stat}`);
                    const value = document.getElementById(`stat-${stat}-value`);
                    if (slider) {
                        slider.value = data.stats[stat];
                    }
                    if (value) {
                        value.textContent = data.stats[stat];
                    }
                });
                drawRadarChart('radar-chart', data.stats);
            }
        }
    } catch (error) {
        console.error('Load draft error:', error);
    }
}

// Load draft on page load
document.addEventListener('DOMContentLoaded', loadDraft);

// Auto save on input
document.addEventListener('input', autoSave);