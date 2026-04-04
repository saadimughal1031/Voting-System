// Utility functions
const utils = {
  // Show toast notification
  showToast: (message, type = 'info') => {
    const toastContainer = document.getElementById('toast-container') || createToastContainer();
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const messageEl = document.createElement('div');
    messageEl.className = 'toast-message';
    messageEl.textContent = message;
    
    const closeBtn = document.createElement('button');
    closeBtn.className = 'toast-close';
    closeBtn.innerHTML = '&times;';
    closeBtn.onclick = () => toast.remove();
    
    toast.appendChild(messageEl);
    toast.appendChild(closeBtn);
    toastContainer.appendChild(toast);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
      toast.style.animation = 'slideOutRight 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 5000);
  },

  // Show loading overlay
  showLoading: () => {
    let overlay = document.getElementById('loading-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'loading-overlay';
      overlay.className = 'loading-overlay';
      overlay.innerHTML = '<div class="loading-spinner"></div>';
      document.body.appendChild(overlay);
    }
    overlay.style.display = 'flex';
  },

  // Hide loading overlay
  hideLoading: () => {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
      overlay.style.display = 'none';
    }
  },

  // Convert image to base64
  imageToBase64: (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  // Validate CNIC
  validateCNIC: (cnic) => {
    if (!cnic) return 'CNIC is required';
    if (cnic.length !== 13) return 'CNIC must be exactly 13 digits';
    if (!/^\d+$/.test(cnic)) return 'CNIC must contain only digits';
    return null;
  },

  // Format date
  formatDate: (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
};

// Create toast container if it doesn't exist
function createToastContainer() {
  const container = document.createElement('div');
  container.id = 'toast-container';
  container.className = 'toast-container';
  document.body.appendChild(container);
  return container;
}

// Page transition handler
function initPageTransitions() {
  const overlay = document.querySelector('.page-transition-overlay');
  
  // Fade out overlay on load
  if (overlay) {
    setTimeout(() => {
      overlay.classList.add('fade-out');
    }, 100);
  }

  // Intercept link clicks
  const links = document.querySelectorAll('a[href$=".html"]');
  links.forEach(link => {
    link.addEventListener('click', function(e) {
      const href = this.getAttribute('href');
      const target = this.getAttribute('target');

      // Only transition internal links that don't open in new tabs
      if (!href || href.startsWith('http') || target === '_blank' || href.includes('#')) {
        return;
      }

      // Check if it's the same page
      const currentPage = window.location.pathname.split('/').pop() || 'index.html';
      if (href === currentPage) {
        e.preventDefault();
        return;
      }

      e.preventDefault();
      
      // Trigger fade in
      if (overlay) {
        overlay.classList.remove('fade-out');
        overlay.classList.add('fade-in');
        
        // Navigate after transition completes (400ms match with CSS)
        setTimeout(() => {
          window.location.href = href;
        }, 400);
      } else {
        window.location.href = href;
      }
    });
  });
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  // Create toast container
  createToastContainer();
  
  // Initialize transitions
  initPageTransitions();
  
  // Set active nav link
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  const navLinks = document.querySelectorAll('.nav-links a');
  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage || (currentPage === 'index.html' && href === 'index.html')) {
      link.classList.add('active');
    }
  });
});

// Export utils
if (typeof window !== 'undefined') {
  window.utils = utils;
}
