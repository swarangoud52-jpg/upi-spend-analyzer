/**
 * Build the service worker URL respecting Vite's base path
 * (works both at "/" and on subpaths like GitHub Pages "/upi-spend-analyzer/").
 */
export function getServiceWorkerUrl(baseUrl: string): string {
  const normalized = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${normalized}sw.js`;
}

/**
 * Register the service worker in production builds so the app
 * can be installed as a PWA and work offline without interfering with Vite HMR in dev.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
    return;
  }

  window.addEventListener('load', () => {
    const swUrl = getServiceWorkerUrl(import.meta.env.BASE_URL);
    navigator.serviceWorker.register(swUrl).catch((error) => {
      console.error('Service worker registration failed:', error);
    });
  });
}
