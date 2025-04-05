// CertCop Service Worker Registration
console.log('[CertCop] Service Worker registration script loaded');

// Function to register the service worker with retry logic
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    // Wait for the page to load
    window.addEventListener('load', () => {
      // Add a timestamp to prevent caching of service worker
      const swUrl = `/service-worker.js?t=${Date.now()}`;
      
      // Try to register with retry logic
      const registerWithRetry = (retryCount = 0, maxRetries = 3) => {
        console.log(`[CertCop] Attempting service worker registration (attempt ${retryCount + 1} of ${maxRetries + 1})`);
        
        navigator.serviceWorker.register(swUrl, { scope: '/' })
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
            
            // Retry with exponential backoff
            if (retryCount < maxRetries) {
              const delay = Math.pow(2, retryCount) * 1000; // Exponential backoff
              console.log(`[CertCop] Retrying service worker registration in ${delay}ms...`);
              
              setTimeout(() => {
                registerWithRetry(retryCount + 1, maxRetries);
              }, delay);
            } else {
              console.warn('[CertCop] ServiceWorker registration failed after multiple attempts. Falling back to non-SW operation.');
              // Call fallback to ensure images will still refresh even without service worker
              setupImageRefresher();
            }
          });
      };
      
      // Start registration process
      registerWithRetry();
      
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

// Function to clear the image cache with multiple fallbacks and error handling
function clearImageCache() {
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      try {
        navigator.serviceWorker.controller.postMessage({
          action: 'clearImageCache'
        });
        
        console.log('[CertCop] Sent message to clear image cache');
        return true;
      } catch (swError) {
        console.error('[CertCop] Error sending message to service worker:', swError);
        // Continue to fallbacks
      }
    } else {
      console.log('[CertCop] No service worker controller found, using fallbacks');
    }
  } catch (navError) {
    console.error('[CertCop] Error accessing service worker:', navError);
  }
  
  // Fallback 1: Cache API
  try {
    if ('caches' in window) {
      caches.keys().then(cacheNames => {
        for (let name of cacheNames) {
          console.log(`[CertCop] Clearing cache: ${name}`);
          caches.delete(name).catch(err => {
            console.log(`[CertCop] Error deleting cache ${name}:`, err);
          });
        }
      }).catch(err => {
        console.log('[CertCop] Error getting cache keys:', err);
      });
    }
  } catch (cacheError) {
    console.error('[CertCop] Error accessing cache API:', cacheError);
  }
  
  // Fallback 2: Refresh visible images
  try {
    document.querySelectorAll('img').forEach(img => {
      try {
        const src = img.getAttribute('src');
        if (src) {
          const baseUrl = src.split('?')[0];
          // Add a timestamp to force refresh
          img.setAttribute('src', `${baseUrl}?t=${Date.now()}&fresh=true`);
        }
      } catch (imgError) {
        console.error('[CertCop] Error refreshing image:', imgError);
      }
    });
  } catch (domError) {
    console.error('[CertCop] Error accessing DOM:', domError);
  }
  
  // Attempt to clear localStorage cache flags if any
  try {
    localStorage.removeItem('certcop_image_cache_time');
    sessionStorage.removeItem('certcop_image_reload_count');
  } catch (storageError) {
    console.error('[CertCop] Error accessing storage:', storageError);
  }
  
  return false;
}

// Register the service worker
registerServiceWorker();

// Expose functions to the global scope
window.clearImageCacheViaSW = clearImageCache;

// Setup direct image refresher as fallback when service worker doesn't work
function setupImageRefresher() {
  console.log('[CertCop] Setting up direct image refresher fallback');
  
  // Create a MutationObserver to watch for new images
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === 'childList') {
        // Check new nodes for images
        mutation.addedNodes.forEach((node) => {
          if (node.nodeName === 'IMG') {
            refreshImageNode(node);
          } else if (node.querySelectorAll) {
            // Check for images inside added nodes
            node.querySelectorAll('img').forEach(refreshImageNode);
          }
        });
      }
    });
  });
  
  // Configure the observer to watch the entire document for changes
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
  
  // Refresh all existing images on the page
  document.querySelectorAll('img').forEach(refreshImageNode);
  
  // Function to add cache busting to an image node
  function refreshImageNode(img) {
    const currentSrc = img.getAttribute('src');
    if (currentSrc && (currentSrc.includes('/uploads/') || 
                        currentSrc.includes('heroImageUrl') || 
                        currentSrc.includes('logoUrl'))) {
      // Generate cache busting parameters
      const timestamp = Date.now();
      const random = Math.random().toString(36).substring(2, 10);
      
      // Extract base URL without params
      const baseUrl = currentSrc.split('?')[0];
      
      // Create new URL with cache busting
      const newSrc = `${baseUrl}?t=${timestamp}&r=${random}&fallback=true`;
      
      // Only replace if different
      if (currentSrc !== newSrc) {
        img.setAttribute('src', newSrc);
      }
    }
  }
  
  // Periodically refresh all images to ensure they stay current
  setInterval(() => {
    document.querySelectorAll('img').forEach(refreshImageNode);
  }, 5000);
}

// Clear image cache on navigation transitions
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    clearImageCache();
    
    // Also refresh all images when page becomes visible again
    document.querySelectorAll('img').forEach(img => {
      // Force a reload by appending a cache-busting query parameter
      const currentSrc = img.getAttribute('src');
      if (currentSrc && (currentSrc.includes('/uploads/') || 
                          currentSrc.includes('heroImageUrl') || 
                          currentSrc.includes('logoUrl'))) {
        const baseUrl = currentSrc.split('?')[0];
        img.setAttribute('src', `${baseUrl}?reload=${Date.now()}`);
      }
    });
  }
});

// Handle logout event to clear cache with more aggressive approach
window.addEventListener('beforeunload', (event) => {
  // Check if the user is logging out
  if (window.location.pathname.includes('/logout') || 
      window.location.pathname.includes('/auth/login') ||
      document.referrer.includes('/logout') ||
      sessionStorage.getItem('certcop_logging_out') === 'true') {
    console.log('[CertCop] Logout detected, clearing image cache');
    
    // Set a flag in localStorage that we're logging out
    localStorage.setItem('certcop_logout_time', Date.now().toString());
    sessionStorage.setItem('certcop_logging_out', 'true');
    
    // Clear any cached images
    clearImageCache();
    
    // Force reload on next page to ensure clean state
    if ('caches' in window) {
      caches.keys().then(cacheNames => {
        cacheNames.forEach(cacheName => {
          caches.delete(cacheName);
        });
      });
    }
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
      localStorage.setItem('certcop_logout_time', Date.now().toString());
      clearImageCache();
    }
  }
});