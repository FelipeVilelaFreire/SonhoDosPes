const CACHE_NAME = 'sonhodospes-app-v18';
const PRECACHE_URLS = [
    './',
    './index.html',
    './css/styles.css',
    './js/app.js',
    './js/locales/pt-BR.js',
    // './roleta.html',
    // './css/roleta.css',
    // './js/roleta.js',
    // './data/roleta.csv',
    './atendimento.html',
    './css/atendimento.css',
    './js/atendimento.js',
    './inventario.html',
    './js/inventario.js',
    './depara.html',
    './js/depara.js',
    './assets/logo.svg',
    './assets/icon.svg',
    './assets/icon-192.png',
    './assets/icon-512.png',
    './config.json',
    './manifest.json',
    './js/html5-qrcode.min.js',
    'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Inter:wght@300;400;500;600;700&display=swap',
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(PRECACHE_URLS).catch(() => {});
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(
                keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
            );
        }).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);

    if (url.hostname.includes('docs.google.com') || url.hostname.includes('googleusercontent.com') || url.pathname.startsWith('/api/')) {
        return;
    }

    if (url.origin === self.location.origin) {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response && response.ok) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
                    }
                    return response;
                })
                .catch(() => caches.match(request).then((cached) => cached || new Response('', { status: 503 })))
        );
        return;
    }

    if (url.hostname.includes('fonts.googleapis.com') || url.hostname.includes('fonts.gstatic.com')) {
        event.respondWith(
            caches.match(request).then((cached) => {
                if (cached) return cached;
                return fetch(request).then((response) => {
                    if (response && response.ok) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
                    }
                    return response;
                });
            })
        );
    }
});
