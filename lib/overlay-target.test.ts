import { describe, expect, test } from 'bun:test';
import type { ProtocolSessionState, SyncState } from './sync-state';
import { getOverlayState, shouldShowOverlayInActiveTab } from './overlay-target';

const activeSession = { roomId: 'room-1', role: 'host' } as ProtocolSessionState;
const inactiveSession = { roomId: null } as ProtocolSessionState;
const activeRoom: SyncState = {
  enabled: true,
  overlayVisible: true,
  roomRole: 'host',
  transportEnabled: true,
} as SyncState;

describe('overlay target selection', () => {
  test('shows the invited relay without changing the default for new rooms', () => {
    const guest = { ...activeRoom, roomRole: 'guest' as const, serverUrl: 'ws://localhost:8787' };
    const session = { ...activeSession, role: 'guest' as const, serverUrl: 'wss://relay.example.org' };
    expect(getOverlayState(guest, session, true).serverUrl).toBe(session.serverUrl);
    expect(guest.serverUrl).toBe('ws://localhost:8787');
    expect(getOverlayState(guest, { ...session, serverUrl: null }, true).serverUrl).toBe(guest.serverUrl);
  });

  test('shows only in the active tab of an active room session', () => {
    expect(shouldShowOverlayInActiveTab(activeRoom, activeSession, true)).toBe(true);
    expect(shouldShowOverlayInActiveTab(activeRoom, activeSession, false)).toBe(false);
  });

  test('hides outside an active enabled room session', () => {
    expect(shouldShowOverlayInActiveTab({ ...activeRoom, roomRole: 'none' }, activeSession, true)).toBe(false);
    expect(shouldShowOverlayInActiveTab({ ...activeRoom, enabled: false }, activeSession, true)).toBe(false);
    expect(shouldShowOverlayInActiveTab({ ...activeRoom, overlayVisible: false }, activeSession, true)).toBe(false);
    expect(shouldShowOverlayInActiveTab(activeRoom, inactiveSession, true)).toBe(false);
  });
});
