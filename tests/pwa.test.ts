import { describe, expect, it } from 'vitest';
import { getServiceWorkerUrl } from '../src/lib/pwa';

describe('PWA support', () => {
  it('builds the service worker URL for root base path', () => {
    expect(getServiceWorkerUrl('/')).toBe('/sw.js');
  });

  it('builds the service worker URL for a subpath base with trailing slash', () => {
    expect(getServiceWorkerUrl('/upi-spend-analyzer/')).toBe('/upi-spend-analyzer/sw.js');
  });

  it('normalizes a subpath base without a trailing slash', () => {
    expect(getServiceWorkerUrl('/upi-spend-analyzer')).toBe('/upi-spend-analyzer/sw.js');
  });
});
