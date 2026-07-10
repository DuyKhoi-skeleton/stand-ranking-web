// js/database.js - Database Page
import {
    db,
    collection,
    getDocs,
    query,
    orderBy,
    limit,
    startAfter,
    where,
    getCurrentUser
} from './firebase.js';
import { showToast, showLoading, hideLoading, formatDate, truncateText } from './utils.js';

let allStands = [];
let filteredStands = [];
let lastDoc = null;
let hasMore = true;
let isLoading = false;

// DOM elements
document.addEventListener('DOMContentLoaded', () => {
    loadStands();
    setupSearch();
    setupFilters();
    setupSort();
    setupPagination();
});

// Load stands from Firestore
async function loadStands(reset = true) {
    if (isLoading) return;
    isLoading = true;
    
    if (reset) {
        allStands = [];
        filteredStands = [];
        lastDoc = null;
        hasMore = true;
        document.getElementById('stands-grid').innerHTML = '';
    }
    
    showLoading('stands-grid');
    
    try {
        let q = query(
            collection(db, 'stands'),
            orderBy('createdAt', 'desc'),
            limit(12)
        );
        
        if (lastDoc && !reset) {
            q = query(
                collection(db, 'stands'),
                orderBy('createdAt', 'desc'),
                startAfter(lastDoc),
                limit(12)
            );
        }
        
        const snapshot = await getDocs(q);
        
        if (snapshot.empty) {
            hasMore = false;
            if (reset) {
                document.getElementById('stands-grid').innerHTML = `
                    <div style="text-align: center; padding: 4rem;">
                        <h3>No stands found</h3>
                        <p style="color: var(--text-gray);">Create your first stand!</p>
                        <a href="/create.html" class="btn btn-primary" style="margin-top: 1rem;">Create Stand</a>
                    </div>
                `;
            }
            hideLoading('stands-grid');
            isLoading = false;
            return;
        }
        
        lastDoc = snapshot.docs[snapshot.docs.length - 1];
        
        const stands = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        
        if (reset) {
            allStands = stands;
            filteredStands = stands;
            renderStands(stands);
        } else {
            allStands = [...allStands, ...stands];
            filteredStands = [...filteredStands, ...stands];
            appendStands(stands);
        }
        
        hasMore = snapshot.docs.length === 12;
        
    } catch (error) {
        console.error('Error loading stands:', error);
        showToast('Error loading stands', 'error');
    } finally {
        hideLoading('stands-grid');
        isLoading = false;
    }
}

// Render stands
function renderStands(stands) {
    const grid = document.getElementById('stands-grid');
    grid.innerHTML = '';
    appendStands(stands);
}

// Append stands to grid
function appendStands(stands) {
    const grid = document.getElementById('stands-grid');
    
    stands.forEach(stand => {
        const card = createStandCard(stand);
        grid.appendChild(card);
    });
}

// Create stand card
function createStandCard(stand) {
    const card = document.createElement('div');
    card.className = 'stand-card';
    card.setAttribute('data-id', stand.id);
    
    const imageURL = stand.imageURL || '/api/placeholder/400/300';
    const rankColors = {
        'E': '#4caf50',
        'D': '#8bc34a',
        'C': '#ffeb3b',
        'B': '#ff9800',
        'A': '#f44336',
        'S': '#9c27b0',
        'SS': '#e91e63',
        'SSS': '#ff1744'
    };
    const rankColor = rankColors[stand.rank] || '#ffd700';
    
    card.innerHTML = `
        <img src="${imageURL}" alt="${stand.name}" class="stand-card-image" loading="lazy">
        <div class="stand-card-content">
            <h3 class="stand-card-title">${stand.name}</h3>
            <p class="stand-card-user">👤 ${stand.user || 'Unknown'}</p>
            <span class="stand-card-rank" style="background: ${rankColor}; color: var(--primary-black);">
                ${stand.rank || 'N/A'}
            </span>
            ${stand.ownerName ? `<p style="color: var(--text-gray); font-size: 0.8rem; margin-top: 0.5rem;">Created by: ${stand.ownerName}</p>` : ''}
            <p style="color: var(--text-gray); font-size: 0.8rem; margin-top: 0.3rem;">
                ${formatDate(stand.createdAt)}
            </p>
        </div>
    `;
    
    card.addEventListener('click', () => {
        window.location.href = `/stand.html?id=${stand.id}`;
    });
    
    return card;
}

// Setup search
function setupSearch() {
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', debounce((e) => {
            const query = e.target.value.toLowerCase();
            filterStands(query);
        }, 300));
    }
}

// Setup filters
function setupFilters() {
    const filterRank = document.getElementById('filter-rank');
    const filterType = document.getElementById('filter-type');
    
    if (filterRank) {
        filterRank.addEventListener('change', () => applyFilters());
    }
    
    if (filterType) {
        filterType.addEventListener('change', () => applyFilters());
    }
}

// Setup sort
function setupSort() {
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
        sortSelect.addEventListener('change', () => applyFilters());
    }
}

// Filter stands
function filterStands(query) {
    const filterRank = document.getElementById('filter-rank')?.value || 'all';
    const filterType = document.getElementById('filter-type')?.value || 'all';
    const sortBy = document.getElementById('sort-select')?.value || 'name';
    
    let filtered = allStands;
    
    // Search query
    if (query) {
        filtered = filtered.filter(stand => 
            stand.name.toLowerCase().includes(query) ||
            stand.user.toLowerCase().includes(query) ||
            (stand.description && stand.description.toLowerCase().includes(query))
        );
    }
    
    // Rank filter
    if (filterRank !== 'all') {
        filtered = filtered.filter(stand => stand.rank === filterRank);
    }
    
    // Type filter
    if (filterType !== 'all') {
        filtered = filtered.filter(stand => stand.type === filterType);
    }
    
    // Sort
    switch (sortBy) {
        case 'name':
            filtered.sort((a, b) => a.name.localeCompare(b.name));
            break;
        case 'rank':
            const rankOrder = { 'SSS': 10, 'SS': 9, 'S': 8, 'A': 7, 'B': 6, 'C': 5, 'D': 4, 'E': 3, 'F': 2, 'N/A': 1 };
            filtered.sort((a, b) => (rankOrder[a.rank] || 0) - (rankOrder[b.rank] || 0));
            break;
        case 'created':
            filtered.sort((a, b) => {
                const dateA = a.createdAt?.toDate?.() || new Date(0);
                const dateB = b.createdAt?.toDate?.() || new Date(0);
                return dateB - dateA;
            });
            break;
        default:
            break;
    }
    
    filteredStands = filtered;
    renderStands(filtered);
}

// Apply all filters
function applyFilters() {
    const searchInput = document.getElementById('search-input');
    const query = searchInput ? searchInput.value.toLowerCase() : '';
    filterStands(query);
}

// Setup pagination
function setupPagination() {
    // Infinite scroll
    const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoading) {
            loadStands(false);
        }
    }, {
        rootMargin: '200px'
    });
    
    const sentinel = document.createElement('div');
    sentinel.id = 'infinite-scroll-sentinel';
    sentinel.style.height = '20px';
    document.getElementById('stands-grid')?.appendChild(sentinel);
    observer.observe(sentinel);
    
    // Load more button alternative
    const loadMoreBtn = document.getElementById('load-more');
    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', () => loadStands(false));
    }
}

// Debounce helper
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Get unique types and ranks for filters
async function loadFilterOptions() {
    try {
        const snapshot = await getDocs(collection(db, 'stands'));
        const types = new Set();
        const ranks = new Set();
        
        snapshot.docs.forEach(doc => {
            const data = doc.data();
            if (data.type) types.add(data.type);
            if (data.rank) ranks.add(data.rank);
        });
        
        populateFilter('filter-type', types);
        populateFilter('filter-rank', ranks);
        
    } catch (error) {
        console.error('Error loading filter options:', error);
    }
}

function populateFilter(filterId, options) {
    const select = document.getElementById(filterId);
    if (!select) return;
    
    const sorted = Array.from(options).sort();
    sorted.forEach(option => {
        const opt = document.createElement('option');
        opt.value = option;
        opt.textContent = option;
        select.appendChild(opt);
    });
}

// Load filter options on page load
document.addEventListener('DOMContentLoaded', loadFilterOptions);