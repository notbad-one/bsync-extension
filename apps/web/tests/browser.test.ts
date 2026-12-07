import { describe, expect, test } from 'bun:test';
import { getBrowserPreference, normalizeStoreUrl } from '../src/browser';
import { isExtensionBridgeResponse, probeExtension } from '../src/extension-bridge';

describe('browser store preference', () => {
  test('prefers Firefox without hiding Chrome', () => {
    expect(getBrowserPreference('Mozilla/5.0 Firefox/142.0')).toBe('firefox');
  });

  test('recognizes Chromium-family browsers', () => {
    expect(getBrowserPreference('Mozilla/5.0 Edg/140.0 Chrome/140.0')).toBe('chrome');
  });

  test('accepts only HTTPS store links', () => {
    expect(normalizeStoreUrl('https://example.com/item')).toBe('https://example.com/item');
    expect(normalizeStoreUrl('javascript:alert(1)')).toBeNull();
  });
});

test('extension bridge response is narrowly validated', () => {
  expect(isExtensionBridgeResponse({ source: 'bsync:extension', version: 1, type: 'bsync:extension-ready', requestId: 'a', ok: true })).toBeTrue();
  expect(isExtensionBridgeResponse({ source: 'other', version: 1, type: 'bsync:extension-ready', requestId: 'a', ok: true })).toBeFalse();
});

test('extension probe survives a content bridge listener starting late', async () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const listeners = new Set<(event: MessageEvent<unknown>) => void>();
  let sends = 0;
  let fakeWindow: Window;
  fakeWindow = {
    location: { origin: 'http://localhost:5173' },
    addEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
      listeners.add(listener as (event: MessageEvent<unknown>) => void);
    },
    removeEventListener: (_type: string, listener: EventListenerOrEventListenerObject) => {
      listeners.delete(listener as (event: MessageEvent<unknown>) => void);
    },
    postMessage: (request: unknown) => {
      sends += 1;
      if (sends < 2) return;
      const requestId = (request as { requestId: string }).requestId;
      for (const listener of listeners) {
        listener({
          source: fakeWindow,
          origin: fakeWindow.location.origin,
          data: {
            source: 'bsync:extension',
            version: 1,
            type: 'bsync:extension-ready',
            requestId,
            ok: true,
            payload: { nonce: 'late_listener_nonce' },
          },
        } as MessageEvent<unknown>);
      }
    },
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
  } as unknown as Window;

  Object.defineProperty(globalThis, 'window', { configurable: true, value: fakeWindow });
  try {
    expect(await probeExtension()).toBe(true);
    expect(sends).toBeGreaterThanOrEqual(2);
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else delete (globalThis as { window?: Window }).window;
  }
});
