import { Layout } from './components';
import { InvitePage } from './pages/InvitePage';
import { LandingPage } from './pages/LandingPage';
import { PrivacyPage } from './pages/PrivacyPage';

const button = 'inline-flex min-h-12 items-center justify-between gap-4 border border-[var(--border-default)] bg-[var(--surface-0)] px-4 py-3 font-bold leading-[1.2] text-[var(--text-primary)] no-underline transition-[background-color,border-color,color,transform] duration-150 hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)] active:translate-x-px active:translate-y-px';

function routeFor(pathname: string): 'home' | 'invite' | 'privacy' | 'missing' {
  const normalized = pathname.replace(/\/index\.html$/u, '').replace(/\/$/u, '') || '/';
  if (normalized === '/') return 'home';
  if (normalized === '/invite') return 'invite';
  if (normalized === '/privacy') return 'privacy';
  return 'missing';
}

export function App() {
  const route = routeFor(window.location.pathname);
  return (
    <Layout>
      {route === 'home' && <LandingPage />}
      {route === 'invite' && <InvitePage />}
      {route === 'privacy' && <PrivacyPage />}
      {route === 'missing' && <section class="min-h-[calc(100vh-11.5rem)] py-32"><p class="mb-6 flex items-center gap-3 font-[family-name:var(--font-mono)] text-[0.72rem] uppercase tracking-[0.12em] text-[var(--text-secondary)]"><span class="text-[var(--accent-cyan)]">404</span> Route missing</p><h1 class="m-0 max-w-[850px] text-[clamp(3rem,7vw,6.8rem)] leading-[0.92] tracking-[-0.055em]">Signal not found.</h1><a class={`${button} mt-8`} href="/">Return home</a></section>}
    </Layout>
  );
}
