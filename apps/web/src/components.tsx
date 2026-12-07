import type { ComponentChildren } from 'preact';
import { getBrowserPreference, normalizeStoreUrl, type BrowserPreference } from './browser';

const button = 'inline-flex min-h-12 items-center justify-between gap-4 border border-[var(--border-default)] bg-[var(--surface-0)] px-4 py-3 font-bold leading-[1.2] text-[var(--text-primary)] no-underline transition-[background-color,border-color,color,transform] duration-150 hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)] active:translate-x-px active:translate-y-px disabled:cursor-not-allowed disabled:border-[var(--border-subtle)] disabled:text-[var(--text-muted)]';
const label = 'font-[family-name:var(--font-mono)] text-[0.72rem] uppercase tracking-[0.12em]';

const storeConfig = {
  chrome: {
    name: 'Chrome Web Store',
    url: normalizeStoreUrl(import.meta.env.VITE_CHROME_STORE_URL),
  },
  firefox: {
    name: 'Firefox Add-ons',
    url: normalizeStoreUrl(import.meta.env.VITE_FIREFOX_STORE_URL),
  },
} as const;

export function Layout({ children }: { children: ComponentChildren }) {
  return (
    <div class="relative min-h-screen overflow-hidden bg-[linear-gradient(90deg,transparent_calc(100%-1px),rgba(101,243,255,0.035)_1px)_0_0/72px_72px,linear-gradient(transparent_calc(100%-1px),rgba(101,243,255,0.035)_1px)_0_0/72px_72px,radial-gradient(circle_at_80%_16%,rgba(101,243,255,0.08),transparent_24rem),var(--bg-0)] before:pointer-events-none before:fixed before:top-0 before:left-[clamp(1rem,4vw,4rem)] before:z-0 before:h-screen before:w-px before:bg-[var(--border-subtle)]">
      <header class="relative z-10 mx-auto flex min-h-[4.5rem] w-[min(100%-2rem,1280px)] items-center justify-between border-b border-[var(--border-default)] sm:min-h-[5.5rem]">
        <a class="inline-flex items-center gap-3 text-[var(--text-primary)] no-underline" href="/" aria-label="BSync home">
          <span class="grid size-9 place-items-center border border-[var(--accent-cyan)] bg-[var(--accent-cyan)] font-bold text-[var(--bg-0)]" aria-hidden="true">B</span>
          <span class="m-0 font-[family-name:var(--font-logo)] text-[1.15rem] font-normal tracking-[0.08em] sm:text-2xl">BSync</span>
        </a>
        <nav class="flex items-center gap-4 font-[family-name:var(--font-mono)] text-[0.72rem] uppercase tracking-[0.08em] sm:gap-[clamp(1rem,3vw,2.5rem)]" aria-label="Primary navigation">
          <a class="hidden text-[var(--text-secondary)] no-underline hover:text-[var(--accent-cyan)] sm:block" href="/">Home</a>
          <a class="text-[var(--text-secondary)] no-underline hover:text-[var(--accent-cyan)]" href="/privacy">Privacy</a>
          <a class="text-[var(--text-secondary)] no-underline hover:text-[var(--accent-cyan)]" href="https://github.com/BADtochka/BSync" rel="noreferrer">Source</a>
        </nav>
      </header>
      <main class="relative z-10 mx-auto w-[min(100%-2rem,1280px)]">{children}</main>
      <footer class="relative z-10 mx-auto flex min-h-24 w-[min(100%-2rem,1280px)] flex-col justify-center gap-6 border-t border-[var(--border-default)] text-[0.78rem] text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
        <span class={label}>BSYNC / OPEN SOURCE</span>
        <span>Browser media coordination, not media streaming.</span>
      </footer>
    </div>
  );
}

export function StoreCtas({ compact = false }: { compact?: boolean }) {
  const preference = getBrowserPreference(navigator.userAgent);
  return (
    <div class="grid content-center gap-3" aria-label="Browser extension downloads">
      <StoreCta browser="chrome" preference={preference} compact={compact} />
      <StoreCta browser="firefox" preference={preference} compact={compact} />
    </div>
  );
}

function StoreCta({ browser, preference, compact }: { browser: keyof typeof storeConfig; preference: BrowserPreference; compact: boolean }) {
  const store = storeConfig[browser];
  const available = store.url !== null;
  const preferred = preference === browser;
  const content = (
    <>
      <span>
        <small class="mb-2 block font-[family-name:var(--font-mono)] text-[0.65rem] font-normal uppercase tracking-[0.08em] text-[var(--text-muted)]">{preferred ? 'Recommended for this browser' : 'Browser extension'}</small>
        {store.name}
      </span>
      <span class={`font-[family-name:var(--font-mono)] text-[0.7rem] uppercase text-[var(--text-muted)] before:content-['[_'] after:content-['_]'] ${available ? 'text-[var(--success)]' : ''}`}>{available ? 'Available' : 'Coming soon'}</span>
    </>
  );

  if (!available) {
    return (
      <span class={`flex ${compact ? 'min-h-20' : 'min-h-[6.5rem]'} items-start justify-between gap-4 border border-[var(--border-default)] bg-[var(--surface-0)] p-5 font-bold text-[var(--text-primary)] sm:items-center ${preferred ? 'border-l-4 border-l-[var(--accent-cyan)]' : ''}`} aria-disabled="true">
        {content}
      </span>
    );
  }
  return (
    <a class={`flex ${compact ? 'min-h-20' : 'min-h-[6.5rem]'} flex-col items-start justify-between gap-4 border border-[var(--border-default)] bg-[var(--surface-0)] p-5 font-bold text-[var(--text-primary)] no-underline transition-[border-color,background-color] duration-150 hover:border-[var(--accent-cyan)] hover:bg-[var(--surface-1)] sm:flex-row sm:items-center ${preferred ? 'border-l-4 border-l-[var(--accent-cyan)]' : ''}`} href={store.url} rel="noreferrer">
      {content}
    </a>
  );
}
