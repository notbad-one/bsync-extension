import { StoreCtas } from '../components';

export function LandingPage() {
  return (
    <>
      <section class="grid min-h-0 grid-cols-1 items-center gap-14 py-16 md:min-h-[min(760px,calc(100vh-5.5rem))] md:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)] md:gap-[clamp(3rem,8vw,8rem)] md:py-[clamp(5rem,11vw,9rem)]">
        <div>
          <p class="mb-6 flex items-center gap-3 font-[family-name:var(--font-mono)] text-[0.72rem] uppercase tracking-[0.12em] text-[var(--text-secondary)]"><span class="text-[var(--accent-cyan)]">01</span> Synchronized browsing</p>
          <h1 class="m-0 max-w-[850px] text-[clamp(2.7rem,14vw,4.5rem)] leading-[0.92] tracking-[-0.055em] md:text-[clamp(3rem,7vw,6.8rem)]">Same moment.<br /><em class="not-italic text-[var(--accent-cyan)]">Different screens.</em></h1>
          <p class="mt-8 max-w-[660px] text-[clamp(1rem,1.5vw,1.2rem)] leading-7 text-[var(--text-secondary)]">BSync keeps a shared page and its video or audio playback aligned across browsers. You bring the content. BSync coordinates the controls.</p>
          <div class="mt-9 grid gap-3 sm:flex sm:flex-wrap">
            <a class="inline-flex min-h-12 items-center justify-between gap-4 border border-[var(--accent-cyan)] bg-[var(--accent-cyan)] px-4 py-3 font-bold leading-[1.2] text-[var(--bg-0)] no-underline transition-[background-color,border-color,color,transform] duration-150 hover:bg-transparent hover:text-[var(--accent-cyan)] active:translate-x-px active:translate-y-px sm:min-w-52" href="#download">Get the extension <span aria-hidden="true">-&gt;</span></a>
            <a class="inline-flex min-h-12 items-center justify-between gap-4 border border-[var(--border-default)] bg-[var(--surface-0)] px-4 py-3 font-bold leading-[1.2] text-[var(--text-primary)] no-underline transition-[background-color,border-color,color,transform] duration-150 hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)] active:translate-x-px active:translate-y-px sm:min-w-52" href="https://github.com/BADtochka/BSync" rel="noreferrer">Inspect source <span aria-hidden="true">^</span></a>
          </div>
        </div>
        <div class="relative w-full max-w-[580px] border border-[var(--border-default)] bg-[var(--surface-0)] before:absolute before:-top-px before:-left-px before:size-4 before:border-t-2 before:border-l-2 before:border-[var(--accent-magenta)] after:absolute after:-right-px after:-bottom-px after:size-4 after:border-r-2 after:border-b-2 after:border-[var(--accent-cyan)]" aria-label="Illustration of two synchronized browser sessions">
          <div class="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] p-4 font-[family-name:var(--font-mono)] text-[0.68rem] tracking-[0.08em]"><span>ROOM / A7F2C9</span><span class="inline-flex items-center gap-2 font-[family-name:var(--font-mono)] text-[0.75rem] uppercase tracking-[0.08em] text-[var(--success)] before:size-[0.55rem] before:border before:border-current before:content-['']">Synced</span></div>
          <div class="flex min-h-[190px] items-center justify-center gap-6 bg-[linear-gradient(135deg,transparent_49.5%,var(--border-subtle)_50%,transparent_50.5%),var(--bg-1)] sm:min-h-[250px]">
            <div class="grid size-14 place-items-center border border-[var(--accent-cyan)] text-[var(--accent-cyan)]" aria-hidden="true">▶</div>
            <div><span class="font-[family-name:var(--font-mono)] text-[0.72rem] uppercase tracking-[0.12em]">HOST MEDIA</span><strong class="mt-1.5 block font-[family-name:var(--font-mono)] text-[clamp(1.7rem,3vw,2.8rem)] font-normal">01:23:08</strong></div>
          </div>
          <div class="h-[3px] bg-[var(--border-subtle)]"><span class="block h-full w-[62%] bg-[var(--accent-magenta)]" /></div>
          <div class="flex flex-col items-start justify-between gap-4 p-4 font-[family-name:var(--font-mono)] text-[0.68rem] tracking-[0.08em] sm:flex-row sm:items-center">
            <span class="flex items-center gap-2 text-[var(--text-secondary)]"><i class="size-[0.45rem] bg-[var(--success)]" /> HOST / DESKTOP</span>
            <span class="flex items-center gap-2 text-[var(--text-secondary)]"><i class="size-[0.45rem] bg-[var(--success)]" /> GUEST / LAPTOP</span>
          </div>
        </div>
      </section>

      <section class="border-t border-[var(--border-default)] py-[clamp(4rem,8vw,7rem)]" aria-labelledby="sequence-title">
        <div>
          <p class="mb-6 flex items-center gap-3 font-[family-name:var(--font-mono)] text-[0.72rem] uppercase tracking-[0.12em] text-[var(--text-secondary)]"><span class="text-[var(--accent-cyan)]">02</span> One clean sequence</p>
          <h2 class="m-0 text-[clamp(2rem,4vw,4rem)] leading-[1.05] tracking-[-0.04em]" id="sequence-title">Create. Share. Watch in sync.</h2>
        </div>
        <ol class="mt-16 grid list-none grid-cols-1 p-0 sm:grid-cols-3">
          <li class="min-h-[170px] border border-[var(--border-default)] p-6 sm:min-h-[210px] sm:border-r-0"><span class="font-[family-name:var(--font-mono)] text-[0.75rem] text-[var(--accent-magenta)]">01</span><strong class="mt-8 block text-[1.3rem] sm:mt-14">Create</strong><p class="leading-relaxed text-[var(--text-secondary)]">Start a private room from the BSync extension.</p></li>
          <li class="min-h-[170px] border border-t-0 border-[var(--border-default)] p-6 sm:min-h-[210px] sm:border-t sm:border-r-0"><span class="font-[family-name:var(--font-mono)] text-[0.75rem] text-[var(--accent-magenta)]">02</span><strong class="mt-8 block text-[1.3rem] sm:mt-14">Share</strong><p class="leading-relaxed text-[var(--text-secondary)]">Send one invite link. No server address or room code entry.</p></li>
          <li class="min-h-[170px] border border-t-0 border-[var(--border-default)] p-6 sm:min-h-[210px] sm:border-t"><span class="font-[family-name:var(--font-mono)] text-[0.75rem] text-[var(--accent-magenta)]">03</span><strong class="mt-8 block text-[1.3rem] sm:mt-14">Sync</strong><p class="leading-relaxed text-[var(--text-secondary)]">Playback and page focus follow the room host.</p></li>
        </ol>
      </section>

      <section class="grid grid-cols-1 gap-12 border-t border-[var(--border-default)] py-[clamp(4rem,8vw,7rem)] md:grid-cols-[minmax(250px,0.75fr)_minmax(400px,1.25fr)] md:gap-[clamp(3rem,8vw,8rem)]" id="download" aria-labelledby="download-title">
        <div>
          <p class="mb-6 flex items-center gap-3 font-[family-name:var(--font-mono)] text-[0.72rem] uppercase tracking-[0.12em] text-[var(--text-secondary)]"><span class="text-[var(--accent-cyan)]">03</span> Install</p>
          <h2 class="m-0 text-[clamp(2rem,4vw,4rem)] leading-[1.05] tracking-[-0.04em]" id="download-title">Choose your browser.</h2>
          <p class="max-w-lg leading-7 text-[var(--text-secondary)]">Both store states are always shown. Your current browser is highlighted when detected.</p>
        </div>
        <StoreCtas />
      </section>
    </>
  );
}
