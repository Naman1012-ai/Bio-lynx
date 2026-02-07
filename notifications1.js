// BioLynk - Enhanced Notifications Handler

class NotificationManager {
  constructor() {
    this.hasPermission = false;
    this.toastContainer = null;
    this.modalContainer = null;
    this.init();
  }

  init() {
    // Create toast container
    this.toastContainer = document.createElement('div');
    this.toastContainer.id = 'toast-container';
    this.toastContainer.className = 'fixed right-4 top-24 z-[100] flex flex-col gap-3';
    document.body.appendChild(this.toastContainer);

    // Create modal container
    this.modalContainer = document.createElement('div');
    this.modalContainer.id = 'modal-container';
    this.modalContainer.className = 'fixed inset-0 z-[200] hidden';
    document.body.appendChild(this.modalContainer);
  }

  // Request notification permission
  async requestPermission() {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      this.hasPermission = permission === 'granted';
      return this.hasPermission;
    }
    return false;
  }

  // Show toast notification
  showToast(message, type = 'info', duration = 4000) {
    const toast = document.createElement('div');

    const icons = {
      success: `<svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
      </svg>`,
      error: `<svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"/>
      </svg>`,
      warning: `<svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
      </svg>`,
      info: `<svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
      </svg>`
    };

    const colors = {
      success: 'from-green-500 to-green-600 shadow-green-500/30',
      error: 'from-red-500 to-red-600 shadow-red-500/30',
      warning: 'from-amber-500 to-amber-600 shadow-amber-500/30',
      info: 'from-blue-500 to-blue-600 shadow-blue-500/30'
    };

    toast.className = `
      notification-toast flex items-center gap-3 px-5 py-4 rounded-2xl text-white
      bg-gradient-to-r ${colors[type]} shadow-2xl backdrop-blur-lg
      transform translate-x-full transition-all duration-500 ease-out
      border border-white/20 min-w-[280px] max-w-[400px]
    `;

    toast.innerHTML = `
      <div class="animate-bounce-in flex-shrink-0">
        ${icons[type]}
      </div>
      <p class="flex-1 text-sm font-medium">${message}</p>
      <button class="flex-shrink-0 opacity-60 transition-opacity hover:opacity-100" onclick="this.parentElement.remove()">
        <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>
    `;

    this.toastContainer.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => {
      toast.classList.add('show');
      toast.classList.remove('translate-x-full');
    });

    // Auto remove
    setTimeout(() => {
      toast.classList.remove('show');
      toast.classList.add('translate-x-full');
      setTimeout(() => toast.remove(), 500);
    }, duration);

    // Browser notification
    if (this.hasPermission && type === 'error') {
      new Notification('BioLynk Alert', {
        body: message,
        icon: '/favicon.ico'
      });
    }
  }

  // Show emergency blood request notification (for donors)
  showEmergencyRequest(request, onAccept, onIgnore) {
    // Create overlay
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 z-[150] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm';
    overlay.style.animation = 'fadeIn 0.3s ease-out';

    const modal = document.createElement('div');
    modal.className = `w-full max-w-md transform rounded-3xl border border-white/10 bg-gradient-to-br from-gray-900 to-gray-800 p-8 shadow-2xl`;
    modal.style.animation = 'bounceIn 0.5s ease-out';

    modal.innerHTML = `
      <div class="text-center">
        <!-- Emergency Badge -->
        <div class="mb-6 inline-flex animate-pulse items-center gap-2 rounded-full bg-red-500/20 px-4 py-2 text-sm font-bold text-red-400">
          <svg class="h-5 w-5 animate-bounce" fill="currentColor" viewBox="0 0 24 24">
            <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
          </svg>
          EMERGENCY REQUEST
        </div>
        
        <!-- Blood Group Display -->
        <div class="relative mx-auto mb-6 h-32 w-32">
          <div class="absolute inset-0 animate-ping rounded-full bg-red-500/20"></div>
          <div class="absolute inset-0 animate-pulse rounded-full bg-red-500/40"></div>
          <div class="relative flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-700 shadow-2xl shadow-red-500/50">
            <span class="text-4xl font-black text-white">${request.bloodGroup}</span>
          </div>
        </div>
        
        <!-- Hospital Info -->
        <h3 class="mb-2 text-2xl font-bold text-white">${request.hospitalName}</h3>
        <p class="mb-2 text-gray-400">needs <span class="font-semibold text-white">${request.quantity} unit(s)</span> of blood</p>
        <p class="mb-8 text-sm text-gray-500">Urgent medical emergency • Just now</p>
        
        <!-- Action Buttons -->
        <div class="flex gap-4">
          <button id="ignore-request-btn" class="flex-1 rounded-2xl bg-gray-700 px-6 py-4 font-semibold text-white transition-all hover:scale-105 hover:bg-gray-600">
            <svg class="mx-auto mb-1 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
            </svg>
            Ignore
          </button>
          <button id="accept-request-btn" class="flex-1 rounded-2xl bg-gradient-to-r from-green-500 to-green-600 px-6 py-4 font-bold text-white shadow-lg shadow-green-500/30 transition-all hover:scale-105 hover:from-green-600 hover:to-green-700">
            <svg class="mx-auto mb-1 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
            </svg>
            Accept & Donate
          </button>
        </div>
      </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    // Play sound effect (optional - needs audio file)
    // new Audio('/sounds/emergency.mp3').play();

    // Handle accept
    modal.querySelector('#accept-request-btn').onclick = () => {
      overlay.style.animation = 'fadeOut 0.3s ease-out forwards';
      setTimeout(() => {
        overlay.remove();
        if (onAccept) onAccept(request);
      }, 300);
    };

    // Handle ignore
    modal.querySelector('#ignore-request-btn').onclick = () => {
      overlay.style.animation = 'fadeOut 0.3s ease-out forwards';
      setTimeout(() => {
        overlay.remove();
        if (onIgnore) onIgnore(request);
      }, 300);
    };

    // Browser notification
    if (this.hasPermission) {
      new Notification('🩸 Emergency Blood Request!', {
        body: `${request.hospitalName} urgently needs ${request.bloodGroup} blood.`,
        icon: '/favicon.ico',
        requireInteraction: true
      });
    }
  }

  // Show thank you modal after accepting
  showThankYou() {
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm';
    overlay.style.animation = 'fadeIn 0.3s ease-out';

    const modal = document.createElement('div');
    modal.className = `relative w-full max-w-md overflow-hidden rounded-3xl border border-green-500/30 bg-gradient-to-br from-green-900 to-gray-900 p-10 text-center shadow-2xl`;
    modal.style.animation = 'bounceIn 0.6s ease-out';

    // Add confetti particles
    let confettiHTML = '';
    const colors = ['#ef4444', '#22c55e', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6'];
    for (let i = 0; i < 30; i++) {
      const color = colors[Math.floor(Math.random() * colors.length)];
      const left = Math.random() * 100;
      const delay = Math.random() * 2;
      const size = 6 + Math.random() * 8;
      confettiHTML += `<div class="confetti" style="left: ${left}%; background: ${color}; width: ${size}px; height: ${size}px; animation-delay: ${delay}s; border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};"></div>`;
    }

    modal.innerHTML = `
      <div class="pointer-events-none absolute inset-0">${confettiHTML}</div>
      
      <!-- Heart Icon -->
      <div class="relative mb-6">
        <div class="thank-you-heart animate-heartbeat text-6xl">❤️</div>
        <div class="absolute inset-0 flex items-center justify-center">
          <div class="h-20 w-20 animate-ping rounded-full bg-red-500/20"></div>
        </div>
      </div>
      
      <!-- Thank You Message -->
      <h2 class="mb-4 text-3xl font-bold text-white">Thank You, Hero!</h2>
      <p class="mb-4 text-lg text-gray-300">Your generosity will help save a life today.</p>
      
      <div class="mb-8 rounded-2xl bg-white/10 p-4">
        <p class="text-sm font-semibold text-green-400">
          🏥 The hospital has been notified. They're expecting you!
        </p>
      </div>
      
      <!-- Life Saved Counter -->
      <div class="mb-6 flex items-center justify-center gap-2 text-sm text-gray-400">
        <svg class="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2C8.5 7 6 10.5 6 14a6 6 0 1012 0c0-3.5-2.5-7-6-12z"/>
        </svg>
        <span>Your single donation can save up to <span class="font-bold text-white">3 lives</span></span>
      </div>
      
      <button id="close-thank-you" class="rounded-xl bg-gradient-to-r from-green-500 to-green-600 px-8 py-3 font-bold text-white shadow-lg shadow-green-500/30 transition-all hover:scale-105 hover:from-green-600 hover:to-green-700">
        Continue
      </button>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    modal.querySelector('#close-thank-you').onclick = () => {
      overlay.style.animation = 'fadeOut 0.3s ease-out forwards';
      setTimeout(() => overlay.remove(), 300);
    };

    // Auto close after 5 seconds
    setTimeout(() => {
      if (document.body.contains(overlay)) {
        overlay.style.animation = 'fadeOut 0.3s ease-out forwards';
        setTimeout(() => overlay.remove(), 300);
      }
    }, 6000);
  }

  // Show inactive reminder
  showInactiveReminder(minutesRemaining) {
    this.showToast(`Your inactive period ends in ${minutesRemaining} minutes. Get ready!`, 'info', 6000);

    if (this.hasPermission) {
      new Notification('BioLynk Reminder', {
        body: `Your inactive period ends in ${minutesRemaining} minutes.`,
        icon: '/favicon.ico'
      });
    }
  }
}

// Add keyframe animations to document
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes fadeOut {
    from { opacity: 1; }
    to { opacity: 0; }
  }
  @keyframes bounceIn {
    0% { opacity: 0; transform: scale(0.3); }
    50% { transform: scale(1.05); }
    70% { transform: scale(0.9); }
    100% { opacity: 1; transform: scale(1); }
  }
  @keyframes confettiFall {
    0% { opacity: 1; transform: translateY(-100%) rotate(0deg); }
    100% { opacity: 0; transform: translateY(100vh) rotate(720deg); }
  }
  .confetti {
    position: absolute;
    animation: confettiFall 3s ease-out forwards;
  }
  @keyframes heartbeat {
    0%, 100% { transform: scale(1); }
    14% { transform: scale(1.15); }
    28% { transform: scale(1); }
    42% { transform: scale(1.15); }
    70% { transform: scale(1); }
  }
  .animate-heartbeat {
    animation: heartbeat 1.5s ease-in-out infinite;
  }
  @keyframes bounce-in {
    0% { transform: scale(0); }
    50% { transform: scale(1.2); }
    100% { transform: scale(1); }
  }
  .animate-bounce-in {
    animation: bounce-in 0.4s ease-out;
  }
`;
document.head.appendChild(styleSheet);

// Create global instance
const notificationManager = new NotificationManager();
