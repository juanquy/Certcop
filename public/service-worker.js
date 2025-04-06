// CertCop Service Worker for advanced cache control
// Version: 1.0.2

// Improved error handling for service worker events
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installed');
  try {
    self.skipWaiting(); // Force activation
  } catch (error) {
    console.error('[Service Worker] Error during installation:', error);
  }
});

self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activated');
  try {
    // Claim clients immediately
    event.waitUntil(
      clients.claim()
        .catch(error => {
          console.error('[Service Worker] Error claiming clients:', error);
        })
    );
  } catch (error) {
    console.error('[Service Worker] Error during activation:', error);
  }
});

// Handle errors globally
self.addEventListener('error', (event) => {
  console.error('[Service Worker] Unhandled error:', event.message, event.filename, event.lineno);
});

self.addEventListener('unhandledrejection', (event) => {
  console.error('[Service Worker] Unhandled promise rejection:', event.reason);
});

const CACHE_NAME = 'certcop-cache-v1';
const DYNAMIC_CACHE_NAME = 'certcop-dynamic-cache-v1';
const IMAGE_CACHE_NAME = 'certcop-image-cache-v1';

// URLs to precache (static assets)
const STATIC_ASSETS = [
  '/',
  '/custom-styles.css',
  '/clear-image-cache.js',
  '/placeholder.png',
  '/images/ssl-certificate.png',
  '/images/dashboard.png'
];

// URLs to exclude from caching
const CACHE_BLACKLIST = [
  '/api/',
  '/auth/',
  '/uploads/'
];

// Install event - precache static assets
self.addEventListener('install', event => {
  console.log('[Service Worker] Installing Service Worker...');
  self.skipWaiting();
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('[Service Worker] Precaching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  console.log('[Service Worker] Activating Service Worker...');
  
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME && 
              cacheName !== DYNAMIC_CACHE_NAME && 
              cacheName !== IMAGE_CACHE_NAME) {
            console.log('[Service Worker] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('[Service Worker] Successfully activated');
      return self.clients.claim();
    })
  );
});

// Special handling for images
function shouldCacheImage(url) {
  const parsedUrl = new URL(url);
  
  // Always bypass cache for uploads directory
  if (parsedUrl.pathname.includes('/uploads/')) {
    return false;
  }
  
  // Check for cache control parameters in the URL
  if (parsedUrl.searchParams.has('nocache') || 
      parsedUrl.searchParams.has('t') ||
      parsedUrl.searchParams.has('timestamp')) {
    return false;
  }
  
  // Default static images can be cached
  return parsedUrl.pathname.match(/\.(png|jpe?g|gif|svg|webp|bmp|ico)$/);
}

// Special handling for API responses
function shouldCacheApiResponse(url) {
  const parsedUrl = new URL(url);
  
  // Never cache authentication or dynamic API requests
  if (parsedUrl.pathname.startsWith('/api/auth/') || 
      parsedUrl.pathname.includes('/session') ||
      parsedUrl.pathname.includes('/settings') ||
      parsedUrl.pathname.includes('/upload')) {
    return false;
  }
  
  // Cache public, read-only API endpoints for a short time
  return parsedUrl.pathname.includes('/api/settings/website/public');
}

// Process image requests with cache busting
function processImageRequest(request) {
  const url = new URL(request.url);
  
  // Special handling for uploaded images - always bypass cache and use network
  if (url.pathname.includes('/uploads/')) {
    // Add timestamp parameter to bust any existing cache
    url.searchParams.set('sw-fetched', Date.now());
    url.searchParams.set('nocache', 'true');
    
    // Create a new request with the modified URL and cache bypass
    const modifiedRequest = new Request(url.toString(), {
      method: request.method,
      headers: request.headers,
      mode: request.mode,
      credentials: request.credentials,
      redirect: request.redirect,
      cache: 'no-store'
    });
    
    return fetch(modifiedRequest, { cache: 'no-store' }).then(response => {
      // Return the response directly without caching
      return response;
    }).catch(error => {
      console.error('[Service Worker] Error fetching uploaded image:', error);
      // If network fetch fails, try the cache as last resort
      return caches.match(request);
    });
  }
  
  // For other images, use the cache-then-network strategy
  return caches.match(request).then(cachedResponse => {
    if (cachedResponse) {
      // Return cached response immediately
      return cachedResponse;
    }
    
    // Fetch from network
    return fetch(request).then(response => {
      // Clone the response
      const clonedResponse = response.clone();
      
      // Cache images selectively
      if (shouldCacheImage(request.url) && response.ok) {
        caches.open(IMAGE_CACHE_NAME).then(cache => {
          cache.put(request, clonedResponse);
        });
      }
      
      return response;
    });
  });
}

// Fetch event - handle all fetch requests
self.addEventListener('fetch', event => {
  const requestUrl = new URL(event.request.url);
  
  // Skip non-GET requests or requests to other domains
  if (event.request.method !== 'GET' || 
      !requestUrl.origin.includes(self.location.origin)) {
    return;
  }
  
  // Special handling for JavaScript files
  if (requestUrl.pathname.endsWith('.js') || 
      requestUrl.pathname.includes('/_next/static/chunks/') || 
      requestUrl.pathname.includes('/_next/static/javascript/')) {
    
    console.log('[Service Worker] Handling JavaScript file:', requestUrl.pathname);
    
    event.respondWith(
      fetch(event.request)
        .then(response => {
          // Clone the response to use it multiple times
          const responseClone = response.clone();
          
          // Create a new response with proper content-type headers
          return responseClone.blob()
            .then(blob => {
              const headers = new Headers(responseClone.headers);
              
              // Ensure the Content-Type header is set correctly
              headers.set('Content-Type', 'application/javascript; charset=utf-8');
              headers.set('X-Content-Type-Options', 'nosniff');
              
              // Return a new response with the correct Content-Type
              return new Response(blob, {
                status: responseClone.status,
                statusText: responseClone.statusText,
                headers: headers
              });
            })
            .catch(error => {
              console.error('[Service Worker] Error processing JS response:', error);
              return response;
            });
        })
        .catch(error => {
          console.error('[Service Worker] Error fetching JS file:', error);
          return caches.match(event.request);
        })
    );
    return;
  }
  
  // Special handling for image files
  if (requestUrl.pathname.match(/\.(png|jpe?g|gif|svg|webp|bmp|ico)($|\?)/)) {
    event.respondWith(processImageRequest(event.request));
    return;
  }
  
  // Check if URL is in the blacklist
  for (const blacklisted of CACHE_BLACKLIST) {
    if (requestUrl.pathname.includes(blacklisted)) {
      // For API requests, bypass cache completely
      if (requestUrl.pathname.startsWith('/api/')) {
        // Some API responses can be cached for a very short time
        if (shouldCacheApiResponse(event.request.url)) {
          event.respondWith(
            fetch(event.request).then(response => {
              const clonedResponse = response.clone();
              
              // Cache the response for 5 seconds
              if (response.ok) {
                caches.open(DYNAMIC_CACHE_NAME).then(cache => {
                  // Add expiration metadata to the response
                  const responseToCache = clonedResponse.clone();
                  const headers = new Headers(responseToCache.headers);
                  headers.append('sw-fetched-time', Date.now());
                  headers.append('sw-ttl', 5000); // 5 seconds TTL
                  
                  const responseOptions = {
                    status: responseToCache.status,
                    statusText: responseToCache.statusText,
                    headers: headers
                  };
                  
                  responseToCache.blob().then(body => {
                    cache.put(event.request, new Response(body, responseOptions));
                  });
                });
              }
              
              return response;
            })
          );
          return;
        }
        
        // Use basic network request for non-cacheable API endpoints
        return;
      }
      
      // For auth pages, use network first, cache as fallback
      event.respondWith(
        fetch(event.request)
          .then(response => {
            return response;
          })
          .catch(() => {
            return caches.match(event.request);
          })
      );
      return;
    }
  }
  
  // For everything else, use cache first, network as fallback
  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      if (cachedResponse) {
        return cachedResponse;
      }
      
      return fetch(event.request).then(response => {
        // Don't cache non-successful responses
        if (!response || response.status !== 200) {
          return response;
        }
        
        // Clone the response before using it
        const responseToCache = response.clone();
        
        // Cache successful responses
        caches.open(DYNAMIC_CACHE_NAME).then(cache => {
          cache.put(event.request, responseToCache);
        });
        
        return response;
      });
    })
  );
});

// Handle communication from the client pages
self.addEventListener('message', event => {
  if (event.data.action === 'clearImageCache') {
    console.log('[Service Worker] Clearing image cache');
    
    caches.open(IMAGE_CACHE_NAME).then(cache => {
      cache.keys().then(keys => {
        console.log(`[Service Worker] Found ${keys.length} cached images to clear`);
        keys.forEach(request => {
          // Check if request URL contains any of the patterns
          const url = request.url;
          if (url.includes('/uploads/') || 
              url.includes('heroImageUrl') || 
              url.includes('logoUrl')) {
            cache.delete(request);
            console.log(`[Service Worker] Cleared cache for: ${url}`);
          }
        });
      });
    });
  }
  
  if (event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
});

// Handle push notifications (for future features)
self.addEventListener('push', event => {
  let notificationData = { title: 'New Notification', body: 'Something happened!' };
  
  if (event.data) {
    notificationData = JSON.parse(event.data.text());
  }
  
  const options = {
    body: notificationData.body,
    icon: '/images/ssl-certificate.png',
    badge: '/images/ssl-certificate.png',
    data: notificationData
  };
  
  event.waitUntil(
    self.registration.showNotification(notificationData.title, options)
  );
});

console.log('[Service Worker] Service Worker registered and ready');