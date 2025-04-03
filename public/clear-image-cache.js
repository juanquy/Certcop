// Enhanced script to clear browser image cache on the client side
console.log('[CertCop] Enhanced image cache clearing script v2.0 loaded');

// Function to clear image cache with improved targeting and debugging
function clearImageCache() {
  // Get all images on the page
  const allImages = Array.from(document.querySelectorAll('img'));
  console.log(`[CertCop] Found ${allImages.length} total images on page`);
  
  // Target specific images we want to refresh with improved selectors
  const imagesToClear = [
    // Get all img elements whose src contains these substrings
    ...Array.from(document.querySelectorAll('img[src*="logoUrl"]')),
    ...Array.from(document.querySelectorAll('img[src*="heroImageUrl"]')),
    // Clear all images from the uploads directory
    ...Array.from(document.querySelectorAll('img[src*="/uploads/"]')),
    // Also target specifically in the settings and landing page
    ...Array.from(document.querySelectorAll('.w-16.h-16 img')), // Small preview images
    ...Array.from(document.querySelectorAll('.rounded-lg.shadow-lg img')), // Hero image container
    // And any image that might be broken
    ...Array.from(document.querySelectorAll('img[src=""]')),
    ...Array.from(document.querySelectorAll('img:not([src])'))
  ];

  // Remove duplicates
  const uniqueImages = [...new Set(imagesToClear)];
  console.log(`[CertCop] Clearing cache for ${uniqueImages.length} images`);

  // For each image, set a fresh src with strong cache busting
  uniqueImages.forEach(img => {
    const currentSrc = img.getAttribute('src');
    if (currentSrc) {
      // Parse the current URL
      try {
        // Strip any existing query parameters
        const baseUrl = currentSrc.split('?')[0];
        // Use triple cache busting mechanism
        const cacheBuster = Date.now();
        const randomValue = Math.random().toString(36).substring(2, 10);
        const nonceValue = crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
        
        // Construct new URL with aggressive cache busting
        const newSrc = `${baseUrl}?t=${cacheBuster}&r=${randomValue}&nonce=${nonceValue}`;
        
        // Only update if changed to avoid unnecessary reloads
        if (currentSrc !== newSrc) {
          console.log(`[CertCop] Refreshing image: ${currentSrc.substring(0, 40)}... -> ${newSrc.substring(0, 40)}...`);
          
          // Create a new image to preload with forced reload
          const newImg = new Image();
          newImg.onload = () => {
            // Once new image is loaded, update the src
            img.setAttribute('src', newSrc);
            img.style.opacity = '1';
          };
          
          // Add error handling
          newImg.onerror = () => {
            console.error(`[CertCop] Failed to load image: ${newSrc}`);
            // Try to use a fallback
            if (!currentSrc.includes('placeholder')) {
              img.setAttribute('src', '/placeholder.png');
            }
          };
          
          // Trigger the load
          newImg.src = newSrc;
          
          // Add a slight fade effect to help visually indicate refresh
          img.style.transition = 'opacity 0.3s ease';
          img.style.opacity = '0.8';
        }
      } catch (error) {
        console.error('[CertCop] Error processing image:', error);
      }
    }
  });
  
  // Check for broken images and try to reload them
  document.querySelectorAll('img').forEach(img => {
    if (!img.complete || img.naturalHeight === 0) {
      console.log('[CertCop] Found broken image, attempting to reload:', img.src);
      // Try to reload with a timestamp
      if (img.src) {
        const cleanSrc = img.src.split('?')[0];
        img.src = `${cleanSrc}?reload=${Date.now()}`;
      }
    }
  });
  
  // Return the count of processed images
  return uniqueImages.length;
}

// Function to reload the page if images are still broken
function checkForBrokenImages() {
  const brokenImages = Array.from(document.querySelectorAll('img')).filter(img => 
    !img.complete || img.naturalHeight === 0
  );
  
  if (brokenImages.length > 0) {
    console.log(`[CertCop] Found ${brokenImages.length} broken images after attempts to fix`);
    // If we're on the settings page, we might need a harder refresh
    if (window.location.pathname.includes('/settings')) {
      console.log('[CertCop] On settings page with broken images, will reload page if needed');
      
      // Store a reload counter in session storage
      const reloadCount = parseInt(sessionStorage.getItem('certcop_image_reload_count') || '0');
      
      // Only auto-reload once to prevent loops
      if (reloadCount < 1) {
        sessionStorage.setItem('certcop_image_reload_count', (reloadCount + 1).toString());
        console.log('[CertCop] Triggering page reload to fix broken images');
        setTimeout(() => window.location.reload(), 3000);
      }
    }
  } else {
    console.log('[CertCop] All images are loading correctly');
    // Reset reload counter if all is well
    sessionStorage.removeItem('certcop_image_reload_count');
  }
}

// Clear cache immediately
clearImageCache();

// Special handling for landing page
function fixLandingPageImages() {
  if (window.location.pathname === '/' || window.location.pathname === '') {
    // Target specific landing page images
    const logo = document.querySelector('img[src*="ssl-certificate.png"]');
    const dashboard = document.querySelector('img[src*="dashboard.png"]');
    
    if (logo) {
      const cacheBuster = Date.now();
      console.log('[CertCop] Fixing logo image on landing page');
      const originalSrc = logo.getAttribute('src');
      logo.src = `/images/ssl-certificate.png?t=${cacheBuster}`;
    }
    
    if (dashboard) {
      const cacheBuster = Date.now();
      console.log('[CertCop] Fixing dashboard image on landing page');
      const originalSrc = dashboard.getAttribute('src');
      dashboard.src = `/images/dashboard.png?t=${cacheBuster}`;
    }
  }
}

// Clear cache when the DOM loads
document.addEventListener('DOMContentLoaded', () => {
  console.log('[CertCop] DOM loaded, clearing image cache');
  clearImageCache();
  fixLandingPageImages();
  
  // Check for broken images after a short delay
  setTimeout(checkForBrokenImages, 2000);
});

// Clear cache when the page becomes visible
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    console.log('[CertCop] Page became visible, clearing image cache');
    clearImageCache();
    fixLandingPageImages();
  }
});

// Set an interval to periodically clear the cache (every 5 seconds)
setInterval(clearImageCache, 5000);

// Add this script to each page that needs it
function addImageCacheClearer() {
  // Check if we're on a relevant page
  if (
    window.location.pathname.includes('/settings') || 
    window.location.pathname === '/' ||
    window.location.pathname.includes('/dashboard')
  ) {
    console.log('[CertCop] On relevant page, setting up image refresher');
    
    // Add a manual refresh button if on settings page
    if (window.location.pathname.includes('/settings')) {
      const settingsForm = document.querySelector('form');
      if (settingsForm) {
        const refreshButton = document.createElement('button');
        refreshButton.type = 'button';
        refreshButton.className = 'mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500';
        refreshButton.innerHTML = 'Refresh Images';
        refreshButton.onclick = () => {
          const count = clearImageCache();
          alert(`Refreshed ${count} images on the page`);
        };
        
        // Add button after save button
        const saveButton = settingsForm.querySelector('button[type="submit"]');
        if (saveButton && saveButton.parentNode) {
          saveButton.parentNode.appendChild(refreshButton);
        }
      }
    }
  }
}

// Initialize cache clearer UI
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', addImageCacheClearer);
} else {
  addImageCacheClearer();
}

// Expose function to global scope for manual triggers
window.clearCertCopImageCache = clearImageCache;

// Console command to force image refresh
console.log('[CertCop] You can manually refresh images by running: clearCertCopImageCache() in the console');
