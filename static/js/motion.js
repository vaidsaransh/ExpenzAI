/**
 * Expenz V2 - Motion & Micro-Interactions Primitives
 * Conforming to Emil Kowalski's Animation Philosophy
 * - Interruptible springs & physics
 * - Tactile pointer feedback
 * - Sonner-style stacked toasts
 * - Dynamic Island HUD controller
 * - Origin-aware modal & sheet animations
 */

class MotionSystem {
  constructor() {
    this.toastContainer = null;
    this.toasts = [];
    this.dynamicIslandTimer = null;
    this.init();
  }

  init() {
    this.createToastContainer();
    this.setupTactilePointerFeedback();
    this.setupMobileSheetGestures();
  }

  // =========================================================================
  // 1. TACTILE POINTER DOWN FEEDBACK
  // =========================================================================
  setupTactilePointerFeedback() {
    // Add instantaneous feedback on pointerdown for all interactive elements
    document.addEventListener('pointerdown', (e) => {
      const target = e.target.closest('button, .apple-btn, .segment-tab, .mobile-tab-item, .mobile-fab-btn, .transaction-row, .apple-stat-card, .prompt-chip, .cmdk-item');
      if (target) {
        target.style.transform = 'scale(0.96)';
        target.style.transition = 'transform 100ms cubic-bezier(0.23, 1, 0.32, 1)';
        
        const reset = () => {
          target.style.transform = '';
          window.removeEventListener('pointerup', reset);
          window.removeEventListener('pointercancel', reset);
        };
        window.addEventListener('pointerup', reset, { once: true });
        window.addEventListener('pointercancel', reset, { once: true });
      }
    }, { passive: true });
  }

  // =========================================================================
  // MOBILE IOS SHEET SWIPE-TO-DISMISS
  // =========================================================================
  setupMobileSheetGestures() {
    let startY = 0;
    let currentSheet = null;
    let isDragging = false;

    document.addEventListener('touchstart', (e) => {
      const handle = e.target.closest('.sheet-drag-handle, .modal-header');
      if (handle) {
        currentSheet = handle.closest('.modal-sheet');
        if (currentSheet && window.innerWidth <= 768) {
          startY = e.touches[0].clientY;
          isDragging = true;
          currentSheet.style.transition = 'none';
        }
      }
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (!isDragging || !currentSheet) return;
      const deltaY = e.touches[0].clientY - startY;
      if (deltaY > 0) {
        currentSheet.style.transform = `translateY(${deltaY}px)`;
      }
    }, { passive: true });

    document.addEventListener('touchend', (e) => {
      if (!isDragging || !currentSheet) return;
      isDragging = false;
      const deltaY = e.changedTouches[0].clientY - startY;
      currentSheet.style.transition = '';
      if (deltaY > 100) {
        const modal = currentSheet.closest('.modal-overlay');
        if (modal) modal.classList.remove('open');
        document.body.style.overflow = '';
      } else {
        currentSheet.style.transform = '';
      }
      currentSheet = null;
    }, { passive: true });
  }

  // =========================================================================
  // 2. DYNAMIC ISLAND / APPLE HUD
  // =========================================================================
  showIsland(message, type = 'success', duration = 3200) {
    const island = document.getElementById('dynamicIsland');
    const msgEl = document.getElementById('islandMessage');
    const pulseEl = document.getElementById('islandPulse');
    if (!island || !msgEl || !pulseEl) return;

    if (this.dynamicIslandTimer) {
      clearTimeout(this.dynamicIslandTimer);
    }

    msgEl.textContent = message;
    pulseEl.className = 'island-icon-pulse ' + (type === 'loading' ? 'loading' : type === 'error' ? 'error' : '');
    
    island.classList.add('visible');

    if (duration > 0) {
      this.dynamicIslandTimer = setTimeout(() => {
        island.classList.remove('visible');
      }, duration);
    }
  }

  hideIsland() {
    const island = document.getElementById('dynamicIsland');
    if (island) island.classList.remove('visible');
  }

  // =========================================================================
  // 3. SONNER-STYLE STACKED TOAST NOTIFICATIONS
  // =========================================================================
  createToastContainer() {
    if (document.getElementById('toastContainer')) return;
    const container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
    this.toastContainer = container;
  }

  toast(message, type = 'success', duration = 3500) {
    if (!this.toastContainer) this.createToastContainer();

    const toastEl = document.createElement('div');
    toastEl.className = 'toast-card';

    const iconHtml = type === 'success' 
      ? `<div class="toast-icon success"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg></div>`
      : type === 'error'
      ? `<div class="toast-icon error"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></div>`
      : `<div class="toast-icon info"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg></div>`;

    toastEl.innerHTML = `
      ${iconHtml}
      <div style="flex-grow: 1;">${message}</div>
    `;

    this.toastContainer.appendChild(toastEl);

    // RequestAnimationFrame to trigger enter transition smoothly
    requestAnimationFrame(() => {
      toastEl.classList.add('show');
    });

    // Auto dismiss
    setTimeout(() => {
      toastEl.classList.remove('show');
      toastEl.classList.add('hide');
      setTimeout(() => {
        if (toastEl.parentNode) toastEl.parentNode.removeChild(toastEl);
      }, 250);
    }, duration);
  }

  // =========================================================================
  // 4. SLIDING SEGMENTED CONTROL PILL
  // =========================================================================
  updateSegmentIndicator(activeBtn) {
    const indicator = document.getElementById('segmentIndicator');
    if (!indicator || !activeBtn) return;

    const parent = activeBtn.parentElement;
    const parentRect = parent.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();

    const left = btnRect.left - parentRect.left + parent.scrollLeft;
    const width = btnRect.width;

    indicator.style.transform = `translateX(${left}px)`;
    indicator.style.width = `${width}px`;
  }

  // =========================================================================
  // 5. ORIGIN-AWARE MODAL OPENING
  // =========================================================================
  openModal(modalId, triggerElement = null) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    const sheet = modal.querySelector('.modal-sheet');
    if (sheet && triggerElement) {
      const rect = triggerElement.getBoundingClientRect();
      const originX = ((rect.left + rect.width / 2) / window.innerWidth) * 100;
      const originY = ((rect.top + rect.height / 2) / window.innerHeight) * 100;
      sheet.style.transformOrigin = `${originX}% ${originY}%`;
    }

    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }
}

// Instantiate global motion helper
window.motion = new MotionSystem();
