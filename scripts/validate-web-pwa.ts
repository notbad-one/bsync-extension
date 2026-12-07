const outputDirectory = 'apps/web/dist';

async function requireFile(path: string): Promise<string> {
  const file = Bun.file(path);
  if (!(await file.exists())) throw new Error(`Missing PWA artifact: ${path}`);
  return file.text();
}

const indexHtml = await requireFile(`${outputDirectory}/index.html`);
if (!/rel="manifest"\s+href="\/manifest\.webmanifest"/u.test(indexHtml)) {
  throw new Error('PWA entrypoint does not reference manifest.webmanifest');
}

const manifest = JSON.parse(await requireFile(`${outputDirectory}/manifest.webmanifest`)) as {
  display?: unknown;
  icons?: unknown;
};
if (manifest.display !== 'standalone' || !Array.isArray(manifest.icons) || manifest.icons.length === 0) {
  throw new Error('PWA manifest must declare standalone display and icons');
}

for (const icon of manifest.icons) {
  if (!icon || typeof icon !== 'object' || typeof (icon as { src?: unknown }).src !== 'string') {
    throw new Error('PWA manifest contains an invalid icon entry');
  }
  const source = (icon as { src: string }).src;
  if (!source.startsWith('/') || source.includes('..')) throw new Error(`PWA icon path is unsafe: ${source}`);
  await requireFile(`${outputDirectory}${source}`);
}

const serviceWorker = await requireFile(`${outputDirectory}/sw.js`);
if (!serviceWorker.includes("event.request.mode === 'navigate'")) {
  throw new Error('Service worker does not provide navigation fallback');
}
if (!serviceWorker.includes("url.pathname.startsWith('/invite')")) {
  throw new Error('Service worker does not preserve the invite route offline');
}
if (!serviceWorker.includes("!url.pathname.startsWith('/invite/')")) {
  throw new Error('Service worker may persist invite requests containing bearer capabilities');
}

console.log('PWA artifact validation passed');
