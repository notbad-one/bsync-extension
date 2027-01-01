import type { ProtocolSessionState, SyncState } from './sync-state';

export function getOverlayState(
  state: SyncState,
  session: ProtocolSessionState,
  isActiveTab: boolean,
): SyncState {
  return {
    ...state,
    serverUrl: session.serverUrl ?? state.serverUrl,
    overlayVisible: shouldShowOverlayInActiveTab(state, session, isActiveTab),
  };
}

export function shouldShowOverlayInActiveTab(
  state: SyncState,
  session: ProtocolSessionState,
  isActiveTab: boolean,
): boolean {
  return (
    isActiveTab &&
    state.enabled &&
    state.overlayVisible &&
    state.roomRole !== 'none' &&
    state.transportEnabled &&
    session.roomId !== null
  );
}
