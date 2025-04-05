// CertCop Service Worker Registration
console.log('[CertCop] Service Worker registration script loaded');

// Function to register the service worker
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    // Wait for the page to load
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/service-worker.js')
        .then(registration => {
          console.log('[CertCop] ServiceWorker registration successful with scope:', registration.scope);
          
          // Check if there's a waiting service worker
          if (registration.waiting) {
            console.log('[CertCop] New ServiceWorker is waiting to activate');
            // Notify the user about the update
            showUpdateNotification(registration);
          }
          
          // Listen for new service workers
          registration.addEventListener('updatefound', () => {
            // A new service worker is installing
            const installingWorker = registration.installing;
            console.log('[CertCop] New ServiceWorker is installing:', installingWorker);
            
            // Listen for state changes
            installingWorker.addEventListener('statechange', () => {
              if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
                console.log('[CertCop] New ServiceWorker is installed and waiting');
                // Notify the user about the update
                showUpdateNotification(registration);
              }
            });
          });
        })
        .catch(error => {
          console.error('[CertCop] ServiceWorker registration failed:', error);
        });
      
      // Listen for controller change
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        console.log('[CertCop] ServiceWorker controller changed');
      });
    });
  } else {
    console.log('[CertCop] ServiceWorker is not supported in this browser');
  }
}

// Function to show update notification
function showUpdateNotification(registration) {
  // Create a notification element
  const notification = document.createElement('div');
  notification.className = 'fixed bottom-4 right-4 bg-blue-600 text-white p-4 rounded-md shadow-lg z-50';
  notification.innerHTML = `
    <div class="flex items-center justify-between">
      <div class="mr-4">
        <p class="font-medium">New update available</p>
        <p class="text-sm">Refresh to apply the latest changes</p>
      </div>
      <button class="bg-white text-blue-600 px-3 py-1 rounded-md hover:bg-blue-100" id="sw-update-button">
        Update
      </button>
    </div>
  `;
  
  // Add to the document
  document.body.appendChild(notification);
  
  // Add click event to the update button
  document.getElementById('sw-update-button').addEventListener('click', () => {
    // Skip waiting and reload the page
    if (registration.waiting) {
      registration.waiting.postMessage({ action: 'skipWaiting' });
    }
    
    // Remove the notification
    notification.remove();
    
    // Reload the page
    window.location.reload();
  });
}

// Function to clear the image cache
function clearImageCache() {
  if (navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      action: 'clearImageCache'
    });
    
    console.log('[CertCop] Sent message to clear image cache');
    return true;
  } else {
    console.log('[CertCop] No service worker controller found');
    return false;
  }
}

// Register the service worker
registerServiceWorker();

// Expose functions to the global scope
window.clearImageCacheViaSW = clearImageCache;

// Clear image cache on navigation transitions
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    clearImageCache();
  }
});

// Handle logout event to clear cache
window.addEventListener('beforeunload', (event) => {
  // Check if the user is logging out
  if (window.location.pathname.includes('/logout') || 
      document.referrer.includes('/logout') ||
      sessionStorage.getItem('certcop_logging_out') === 'true') {
    console.log('[CertCop] Logout detected, clearing image cache');
    clearImageCache();
    sessionStorage.removeItem('certcop_logging_out');
  }
});

// Listen for messages from the main application
window.addEventListener('message', (event) => {
  // Make sure the message is from our application
  if (event.origin === window.location.origin) {
    if (event.data.action === 'clearImageCache') {
      clearImageCache();
    }
    
    if (event.data.action === 'userLogout') {
      console.log('[CertCop] User logout event received');
      sessionStorage.setItem('certcop_logging_out', 'true');
      clearImageCache();
    }
  }
});