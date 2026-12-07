import type { ProtocolSessionState, SyncState } from './sync-state';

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
