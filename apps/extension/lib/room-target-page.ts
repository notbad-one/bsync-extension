import type { RoomTargetPage } from '@bsync/sync-protocol';
import { normalizeSyncUrl, sanitizeObservedPageUrl } from './navigation/normalized-url';

export function createRoomTargetPage(page: {
  title: string;
  url: string;
  hostname: string;
}): RoomTargetPage {
  const url = sanitizeObservedPageUrl(page.url);
  const parsed = new URL(url);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Open an HTTP(S) page before creating or focusing a room');
  }
  return {
    // Tab titles are unbounded, while the v2 wire schema caps them at 300 characters.
    title: (page.title || parsed.hostname || 'Untitled page').slice(0, 300),
    url,
    normalizedUrl: normalizeSyncUrl(url),
    hostname: parsed.hostname,
    createdAt: Date.now(),
  };
}
