import { describe, expect, test } from 'bun:test';
import { createProtocolMessage, isBsyncWsClientMessage, type RoomTargetPage } from '@/lib/sync-protocol';
import {
  canonicalRoomPageUrl,
  isRoomTargetUrl,
  normalizeSyncUrl,
  sanitizeObservedPageUrl,
} from './navigation/normalized-url';
import { normalizeTrustedDomain } from './navigation/trusted-domain';
import { createRoomTargetPage } from './room-target-page';
import { createGuestTargetPageState, mergeRoomTargetPageForFocus } from './room-focus';

describe('normalized room URLs', () => {
  test('limits tab titles to the protocol v2 target page bound', () => {
    const targetPage = createRoomTargetPage({
      title: 'x'.repeat(301),
      url: 'https://example.com/watch',
      hostname: 'example.com',
    });

    expect(targetPage.title).toHaveLength(300);
    expect(
      isBsyncWsClientMessage(
        createProtocolMessage('room:create', { displayName: 'Browser', targetPage }),
      ),
    ).toBe(true);
  });

  test('normalizes host casing, query order, trailing slash, and fragments', () => {
    expect(canonicalRoomPageUrl('HTTPS://WWW.Example.com/watch/?b=2&a=1#episode')).toBe(
      'https://www.example.com/watch?a=1&b=2',
    );
    expect(normalizeSyncUrl('https://example.com/watch#player')).toBe('https://example.com/watch');
  });

  test('creates a protocol-valid target page for www hosts', () => {
    const targetPage = createRoomTargetPage({
      title: 'Watch',
      url: 'https://www.example.com/watch/?b=2&a=1#host',
      hostname: 'www.example.com',
    });

    expect(targetPage).toMatchObject({
      hostname: 'www.example.com',
      normalizedUrl: 'https://www.example.com/watch?a=1&b=2',
    });
    expect(
      isBsyncWsClientMessage(
        createProtocolMessage('room:create', { displayName: 'Browser', targetPage }),
      ),
    ).toBe(true);
  });

  test('matches equivalent room URLs without matching another path', () => {
    const target: RoomTargetPage = {
      title: 'Watch',
      url: 'https://www.example.com/watch/?b=2&a=1#host',
      normalizedUrl: 'https://www.example.com/watch?a=1&b=2',
      hostname: 'www.example.com',
      createdAt: 1,
    };
    expect(isRoomTargetUrl(target, 'https://WWW.EXAMPLE.com/watch?a=1&b=2#guest')).toBe(true);
    expect(isRoomTargetUrl(target, 'https://www.example.com/another?a=1&b=2')).toBe(false);
  });

  test('matches a YouTube theme refresh without conflating videos or playlists', () => {
    const url = 'https://www.youtube.com/watch?v=clip&list=a';
    const target = createRoomTargetPage({ title: 'Clip', url, hostname: 'www.youtube.com' });
    expect(isRoomTargetUrl(target, `${url}&themeRefresh=1`)).toBe(true);
    expect(isRoomTargetUrl(target, 'https://www.youtube.com/watch?themeRefresh=1&list=a&v=clip')).toBe(true);
    expect(isRoomTargetUrl(target, 'https://www.youtube.com/watch?v=other&list=a&themeRefresh=1')).toBe(false);
    expect(isRoomTargetUrl(target, 'https://www.youtube.com/watch?v=clip&list=b&themeRefresh=1')).toBe(false);
    const other = 'https://example.com/watch?themeRefresh=1';
    expect(normalizeSyncUrl(other)).toBe(other);
  });

  test('preserves YouTube Music watch parameters and distinguishes another target', () => {
    const url = 'https://music.youtube.com/watch?v=pLgeUojJdYE&list=OLAK5uy_nqaRYnkkLZwSnWDZv2gBM5TBzZ6D9h1iY';
    const target = createRoomTargetPage({ title: 'Album', url, hostname: 'music.youtube.com' });

    expect(target.url).toBe(url);
    expect(isRoomTargetUrl(target, `${url}#player`)).toBe(true);
    expect(isRoomTargetUrl(target, 'https://music.youtube.com/watch?v=another')).toBe(false);
  });

  test('falls back safely for non-web URLs', () => {
    expect(canonicalRoomPageUrl('not a URL')).toBeNull();
    expect(normalizeSyncUrl('about:blank#section')).toBe('about:blank');
  });

  test('removes capability-bearing fragments before persistent tab storage', () => {
    expect(sanitizeObservedPageUrl('https://bsync.example/invite#secret-capability')).toBe(
      'https://bsync.example/invite',
    );
    expect(sanitizeObservedPageUrl('not a URL#secret')).toBe('');
  });
});

describe('room focus resolution', () => {
  test('creates a pending request for the authoritative guest join target', () => {
    const state = {
      roomCode: 'ROOM01',
      roomRole: 'guest' as const,
      targetPage: null,
      pendingFocusRequest: null,
    };
    const target = createRoomTargetPage({
      title: 'Host album',
      url: 'https://music.youtube.com/watch?v=host&list=album',
      hostname: 'music.youtube.com',
    });

    const resolution = createGuestTargetPageState(
      state,
      target,
      'join',
      'https://music.youtube.com/watch?v=guest',
      [],
    );

    expect(resolution.targetPage).toBeNull();
    expect(resolution.openInCurrentTab).toBe(false);
    expect(resolution.pendingFocusRequest).toMatchObject({ targetPage: target, source: 'join' });
  });

  test('gives every explicit focus action a newer revision for an equivalent URL', () => {
    const current: RoomTargetPage = {
      title: 'Old title',
      url: 'https://music.youtube.com/watch?v=track&list=album',
      normalizedUrl: 'https://music.youtube.com/watch?list=album&v=track',
      hostname: 'music.youtube.com',
      createdAt: 100,
    };
    const next = { ...current, title: 'New title', createdAt: 100 };

    expect(mergeRoomTargetPageForFocus(current, next, next.url)).toMatchObject({
      title: 'New title',
      createdAt: 101,
    });
  });
});

describe('trusted domains', () => {
  test('accepts real hostnames and rejects malformed fallback text', () => {
    expect(normalizeTrustedDomain('https://WWW.Example.com/watch')).toBe('www.example.com');
    expect(normalizeTrustedDomain('not a domain')).toBeNull();
    expect(normalizeTrustedDomain('https://-invalid.example')).toBeNull();
  });
});
