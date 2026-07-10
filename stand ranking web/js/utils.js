// js/utils.js - Utility Functions

// Toast notification system
export function showToast(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toast-container') || createToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => {
            container.removeChild(toast);
        }, 300);
    }, duration);
}

function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
    return container;
}

// Loading spinner
export function showLoading(containerId) {
    const container = document.getElementById(containerId);
    if (container) {
        container.innerHTML = '<div class="loading-spinner"></div>';
    }
}

export function hideLoading(containerId) {
    const container = document.getElementById(containerId);
    if (container) {
        container.innerHTML = '';
    }
}

// Format date
export function formatDate(timestamp) {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

// Generate unique ID
export function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

// Deep clone object
export function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

// Validate stand data
export function validateStandData(data) {
    const required = ['name', 'user', 'type', 'rank', 'description'];
    const errors = [];
    
    for (const field of required) {
        if (!data[field] || data[field].trim() === '') {
            errors.push(`${field} is required`);
        }
    }
    
    // Validate stats
    const stats = ['power', 'speed', 'range', 'durability', 'precision', 'potential'];
    for (const stat of stats) {
        if (data.stats && typeof data.stats[stat] !== 'number') {
            errors.push(`${stat} must be a number`);
        }
        if (data.stats && (data.stats[stat] < 0 || data.stats[stat] > 5)) {
            errors.push(`${stat} must be between 0 and 5`);
        }
    }
    
    return {
        valid: errors.length === 0,
        errors
    };
}

// Download file
export function downloadFile(content, filename, type = 'application/json') {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// Export stand as JSON
export function exportStandAsJSON(standData) {
    const json = JSON.stringify(standData, null, 2);
    downloadFile(json, `${standData.name}.json`, 'application/json');
}

// Import JSON
export function importJSON(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                resolve(data);
            } catch (error) {
                reject(new Error('Invalid JSON file'));
            }
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsText(file);
    });
}

// Print stand
export function printStand() {
    window.print();
}

// Download as PDF (using window.print with PDF)
export function downloadPDF() {
    window.print();
}

// Download as PNG (using canvas)
export function downloadPNG(elementId, filename = 'stand.png') {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    // Use html2canvas or simple screenshot method
    // For simplicity, we'll use the print method
    window.print();
}

// Debounce function
export function debounce(func, wait) {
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

// Truncate text
export function truncateText(text, maxLength = 100) {
    if (text.length <= maxLength) return text;
    return text.substr(0, maxLength) + '...';
}

// Get URL parameters
export function getURLParams() {
    const params = new URLSearchParams(window.location.search);
    const result = {};
    for (const [key, value] of params) {
        result[key] = value;
    }
    return result;
}

// Pagination helper
export function paginate(array, pageSize, pageNumber) {
    const start = (pageNumber - 1) * pageSize;
    return array.slice(start, start + pageSize);
}

// Infinite scroll helper
export function setupInfiniteScroll(loadMoreCallback) {
    const observer = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
            loadMoreCallback();
        }
    }, {
        rootMargin: '100px'
    });
    
    const sentinel = document.createElement('div');
    sentinel.id = 'infinite-scroll-sentinel';
    document.body.appendChild(sentinel);
    observer.observe(sentinel);
    
    return observer;
}