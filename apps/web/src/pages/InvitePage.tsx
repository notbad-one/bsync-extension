import { decodeInviteEnvelope, InviteValidationError, type InviteEnvelopeV2 } from '@bsync/invite';
import { useEffect, useState } from 'preact/hooks';
import { StoreCtas } from '../components';
import { joinWithExtension, probeExtension } from '../extension-bridge';

type BridgeState = 'checking' | 'available' | 'unavailable' | 'joining' | 'joined' | 'error';

const button = 'inline-flex min-h-12 items-center justify-between gap-4 border border-[var(--border-default)] bg-[var(--surface-0)] px-4 py-3 font-bold leading-[1.2] text-[var(--text-primary)] no-underline transition-[background-color,border-color,color,transform] duration-150 hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)] active:translate-x-px active:translate-y-px disabled:cursor-not-allowed disabled:border-[var(--border-subtle)] disabled:text-[var(--text-muted)]';
const primaryButton = `${button} border-[var(--accent-cyan)] bg-[var(--accent-cyan)] text-[var(--bg-0)] hover:bg-transparent`;
const eyebrow = 'mb-6 flex items-center gap-3 font-[family-name:var(--font-mono)] text-[0.72rem] uppercase tracking-[0.12em] text-[var(--text-secondary)]';
const status = 'inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-[0.75rem] uppercase tracking-[0.08em] before:size-[0.55rem] before:border before:border-current before:content-[\'\']';

function parseFragment(): { invite: InviteEnvelopeV2 | null; error: string | null } {
  try {
    // The query string and page URL are deliberately never passed to the invite decoder.
    const fragment = window.location.hash;
    if (!fragment) return { invite: null, error: 'This link has no invite fragment.' };
    return {
      invite: decodeInviteEnvelope(fragment, {
        allowLocal: import.meta.env.DEV || import.meta.env.VITE_ALLOW_LOCAL_INVITES === 'true',
      }),
      error: null,
    };
  } catch (error) {
    if (error instanceof InviteValidationError) {
      const messages: Partial<Record<typeof error.code, string>> = {
        expired: 'This invite has expired. Ask the host for a new link.',
        'invalid-server': 'This invite points to an unsafe or invalid sync server.',
        'unsupported-version': 'This invite was created by an unsupported BSync version.',
      };
      return { invite: null, error: messages[error.code] || 'This invite is malformed or incomplete.' };
    }
    return { invite: null, error: 'This invite could not be read.' };
  }
}

export function InvitePage() {
  const [{ invite, error }, setInviteResolution] = useState(parseFragment);
  const [bridgeState, setBridgeState] = useState<BridgeState>('checking');
  const [bridgeError, setBridgeError] = useState<string | null>(null);

  useEffect(() => {
    const parseCurrentInvite = () => {
      setInviteResolution(parseFragment());
      setBridgeState('checking');
      setBridgeError(null);
    };
    window.addEventListener('hashchange', parseCurrentInvite);
    return () => window.removeEventListener('hashchange', parseCurrentInvite);
  }, []);

  useEffect(() => {
    if (!invite?.expiresAt) return;
    const remaining = invite.expiresAt - Date.now();
    if (remaining <= 0) {
      setInviteResolution(parseFragment());
      return;
    }
    const timeout = window.setTimeout(
      () => setInviteResolution(parseFragment()),
      remaining + 1,
    );
    return () => window.clearTimeout(timeout);
  }, [invite?.expiresAt]);

  useEffect(() => {
    if (!invite) return;
    let active = true;
    const probe = () => probeExtension().then((available) => {
      if (active) {
        setBridgeState((current) =>
          current === 'joining' || current === 'joined'
            ? current
            : available ? 'available' : 'unavailable',
        );
      }
    });
    const probeWhenVisible = () => {
      if (document.visibilityState === 'visible') void probe();
    };
    void probe();
    window.addEventListener('pageshow', probeWhenVisible);
    document.addEventListener('visibilitychange', probeWhenVisible);
    return () => {
      active = false;
      window.removeEventListener('pageshow', probeWhenVisible);
      document.removeEventListener('visibilitychange', probeWhenVisible);
    };
  }, [invite]);

  async function joinRoom(): Promise<void> {
    if (!invite || bridgeState !== 'available') return;
    setBridgeState('joining');
    setBridgeError(null);
    try {
      await joinWithExtension(invite);
      setBridgeState('joined');
    } catch (joinError) {
      setBridgeState('error');
      setBridgeError(joinError instanceof Error ? joinError.message : 'The room could not be opened.');
    }
  }

  async function retryExtension(): Promise<void> {
    setBridgeState('checking');
    setBridgeError(null);
    setBridgeState(await probeExtension() ? 'available' : 'unavailable');
  }

  if (!invite) {
    return (
      <section class="mx-auto grid min-h-[calc(100vh-11.5rem)] max-w-[920px] content-center py-16">
        <div class="border border-t-[3px] border-[var(--border-default)] border-t-[var(--danger)] bg-[var(--surface-0)] p-6 sm:p-[clamp(1.5rem,5vw,4rem)]">
          <p class={eyebrow}><span class="text-[var(--accent-cyan)]">!</span> Invite rejected</p>
          <h1 class="m-0 max-w-[750px] text-[clamp(2.5rem,7vw,5rem)] leading-[0.92] tracking-[-0.055em]">Unable to resolve room.</h1>
          <p class="leading-7 text-[var(--text-secondary)]">{error}</p>
          <a class={`${button} mt-4`} href="/">Return home <span aria-hidden="true">-&gt;</span></a>
        </div>
      </section>
    );
  }

  const server = new URL(invite.serverUrl);
  const expiration = invite.expiresAt ? new Date(invite.expiresAt).toLocaleString() : 'Set by room server';
  return (
    <section class="mx-auto grid min-h-[calc(100vh-11.5rem)] max-w-[920px] content-center py-16">
      <div class="border border-t-[3px] border-[var(--border-default)] border-t-[var(--accent-cyan)] bg-[var(--surface-0)] p-6 sm:p-[clamp(1.5rem,5vw,4rem)]">
        <p class={eyebrow}><span class="text-[var(--accent-cyan)]">IN</span> Private room invite</p>
        <h1 class="m-0 max-w-[750px] text-[clamp(2.5rem,7vw,5rem)] leading-[0.92] tracking-[-0.055em]">You have a room to join.</h1>
        <dl class="mt-12 grid border-t border-[var(--border-subtle)]">
          <div class="grid grid-cols-1 gap-2 border-b border-[var(--border-subtle)] py-4 sm:grid-cols-[minmax(120px,0.4fr)_1fr]"><dt class="font-[family-name:var(--font-mono)] text-[0.7rem] uppercase tracking-[0.08em] text-[var(--text-muted)]">Room status</dt><dd class="m-0 break-words font-[family-name:var(--font-mono)]"><span class={`${status} text-[var(--success)]`}>Invite valid</span></dd></div>
          <div class="grid grid-cols-1 gap-2 border-b border-[var(--border-subtle)] py-4 sm:grid-cols-[minmax(120px,0.4fr)_1fr]"><dt class="font-[family-name:var(--font-mono)] text-[0.7rem] uppercase tracking-[0.08em] text-[var(--text-muted)]">Room</dt><dd class="m-0 break-words font-[family-name:var(--font-mono)]">{invite.roomId}</dd></div>
          <div class="grid grid-cols-1 gap-2 border-b border-[var(--border-subtle)] py-4 sm:grid-cols-[minmax(120px,0.4fr)_1fr]"><dt class="font-[family-name:var(--font-mono)] text-[0.7rem] uppercase tracking-[0.08em] text-[var(--text-muted)]">Relay</dt><dd class="m-0 break-words font-[family-name:var(--font-mono)]">{server.host}</dd></div>
          <div class="grid grid-cols-1 gap-2 border-b border-[var(--border-subtle)] py-4 sm:grid-cols-[minmax(120px,0.4fr)_1fr]"><dt class="font-[family-name:var(--font-mono)] text-[0.7rem] uppercase tracking-[0.08em] text-[var(--text-muted)]">Expires</dt><dd class="m-0 break-words font-[family-name:var(--font-mono)]">{expiration}</dd></div>
        </dl>

        <div class="mt-8 border-l-2 border-[var(--border-default)] pl-5" aria-live="polite">
          {bridgeState === 'checking' && <p class={`${status} text-[var(--accent-cyan)]`}>Checking for extension</p>}
          {bridgeState === 'available' && <button class={`${primaryButton} min-w-56`} type="button" onClick={joinRoom}>Join room <span aria-hidden="true">-&gt;</span></button>}
          {bridgeState === 'joining' && <button class={`${primaryButton} min-w-56`} type="button" disabled>Sending invite...</button>}
          {bridgeState === 'joined' && <p class={`${status} text-[var(--success)]`}>Invite sent to BSync</p>}
          {bridgeState === 'error' && <><p class={`${status} text-[var(--danger)]`}>Join failed</p><p class="max-w-[650px] leading-relaxed text-[var(--text-secondary)]">{bridgeError}</p><button class={`${button} min-w-56`} type="button" onClick={retryExtension}>Try again</button></>}
          {bridgeState === 'unavailable' && <><p class={`${status} text-[var(--warning)]`}>Extension not detected</p><p class="max-w-[650px] leading-relaxed text-[var(--text-secondary)]">Install BSync, return to this exact link, then reload once so the new extension can connect to the page.</p><button class={`${button} min-w-56`} type="button" onClick={() => window.location.reload()}>Reload and detect</button></>}
        </div>
      </div>
      {bridgeState === 'unavailable' && <aside class="border border-t-0 border-[var(--border-default)] p-6"><span class="mb-4 block font-[family-name:var(--font-mono)] text-[0.72rem] uppercase tracking-[0.12em] text-[var(--text-secondary)]">Extension required</span><StoreCtas compact /></aside>}
      <p class="mt-5 font-[family-name:var(--font-mono)] text-[0.68rem] leading-relaxed text-[var(--text-muted)]">The invite capability is read from the URL fragment only. It is not placed in page storage, logs, or the offline cache, and is shared with the extension only after you press Join room.</p>
    </section>
  );
}
