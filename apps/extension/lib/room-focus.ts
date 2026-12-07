import type { RoomTargetPage } from '@bsync/sync-protocol';
import { isRoomTargetUrl } from './navigation/normalized-url';
import { normalizeTrustedDomain } from './navigation/trusted-domain';
import type { FocusRequestSource, RoomFocusRequest, SyncState } from './sync-state';

export type GuestTargetPageResolution = Pick<SyncState, 'targetPage' | 'pendingFocusRequest'> & {
  openInCurrentTab: boolean;
};

function getHttpHostname(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.hostname : null;
  } catch {
    return null;
  }
}

function isTrustedHostname(hostname: string, trustedDomains: string[]): boolean {
  return trustedDomains.some((domain) => normalizeTrustedDomain(domain) === hostname.toLowerCase());
}

export function mergeRoomTargetPageForFocus(
  currentTarget: RoomTargetPage | null,
  nextTarget: RoomTargetPage,
  pageUrl: string,
): RoomTargetPage {
  const createdAt = currentTarget
    ? Math.max(nextTarget.createdAt, currentTarget.createdAt + 1)
    : nextTarget.createdAt;

  if (currentTarget && isRoomTargetUrl(currentTarget, pageUrl)) {
    return { ...currentTarget, ...nextTarget, createdAt };
  }

  return { ...nextTarget, createdAt };
}

export function isRoomTargetTrustedForCurrentTab(
  targetPage: RoomTargetPage,
  activeTabUrl: string | undefined,
  trustedDomains: string[],
): boolean {
  const activeHostname = getHttpHostname(activeTabUrl);
  const targetHostname = targetPage.hostname || getHttpHostname(targetPage.url);
  return Boolean(
    activeHostname &&
    targetHostname &&
    isTrustedHostname(activeHostname, trustedDomains) &&
    isTrustedHostname(targetHostname, trustedDomains),
  );
}

export function createGuestTargetPageState(
  state: Pick<SyncState, 'roomRole' | 'roomCode' | 'targetPage' | 'pendingFocusRequest'>,
  targetPage: RoomTargetPage,
  source: FocusRequestSource,
  activeTabUrl: string | undefined,
  trustedDomains: string[] = [],
): GuestTargetPageResolution {
  if (state.roomRole !== 'guest') {
    return {
      targetPage: state.targetPage ?? targetPage,
      pendingFocusRequest: state.pendingFocusRequest,
      openInCurrentTab: false,
    };
  }

  if (activeTabUrl && isRoomTargetUrl(targetPage, activeTabUrl)) {
    return { targetPage, pendingFocusRequest: null, openInCurrentTab: false };
  }

  if (isRoomTargetTrustedForCurrentTab(targetPage, activeTabUrl, trustedDomains)) {
    return { targetPage, pendingFocusRequest: null, openInCurrentTab: true };
  }

  const pendingFocusRequest: RoomFocusRequest = {
    id: `${state.roomCode}-${targetPage.createdAt}-${source}`,
    targetPage,
    requestedAt: Date.now(),
    source,
  };
  return { targetPage: state.targetPage, pendingFocusRequest, openInCurrentTab: false };
}
