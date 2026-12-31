import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Keep the original font files and unicode ranges. Cache the shared faces across pages.
export function compactAssets(base) {
  return { name: 'compact-assets', hooks: {
    'astro:build:done': ({ dir }) => {
      const prefix = base + '_astro/';
      const asset = name => readFileSync(new URL('_astro/' + name, dir), 'base64');
      for (const file of readdirSync(dir, { recursive: true })) {
        if (!file.endsWith('.html')) continue;
        const path = new URL(file, dir);
        let html = readFileSync(path, 'utf8');
        const faces = new Set();
        html = html.replace(/@font-face\s*\{[^}]+\}/g, rule => {
          if (!rule.includes(prefix) || !/font-family:("?Golos Text"?|Unbounded)/i.test(rule)) return rule;
          faces.add(rule.replace(/url\(([^)]*\/(?:golos-text|unbounded)-(?:latin|cyrillic)-\d+-normal\.[\w-]+\.woff2)\)/g,
            (_, url) => 'url(data:font/woff2;base64,' + asset(url.split('/').pop()) + ')'));
          return '';
        });
        if (faces.size) {
          const css = [...faces].join('\n');
          const name = 'fonts-' + createHash('sha256').update(css).digest('hex').slice(0,16) + '.css';
          writeFileSync(new URL('_astro/' + name, dir), css);
          html = html.replace('</head>', '<link rel="stylesheet" href="' + prefix + name + '"></head>');
        }
        html = html.replace(/src="[^"]*\/_astro\/((?:screwdriver|globe|gear-red|circuit|book|lightning)\.[\w-]+\.svg)"/g,
          (_, name) => 'src="data:image/svg+xml;base64,' + asset(name) + '"');
        writeFileSync(path, securePage(html));
      }
    }
  }};
}

// Hash the static build's inline scripts. No runtime HTML or event handlers are trusted.
function securePage(html) {
  const hashes = new Set();
  for (const [, attrs, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!code || attrs.includes('application/ld+json')) continue;
    const digest = createHash('sha256').update(code.replace(/\r\n?/g, '\n')).digest('base64');
    hashes.add("'sha256-" + digest + "'");
  }
  const policy = [
    "default-src 'self'", "base-uri 'none'", "object-src 'none'", "form-action 'self'",
    "script-src 'self' " + [...hashes].join(' '), "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'", "font-src 'self' data:", "img-src 'self' data: blob:",
    "media-src 'self' blob:", "connect-src 'self' blob:", "frame-src https://yandex.ru",
    "worker-src 'none'"
  ].join('; ');
  const charset = '<meta charset="utf-8">';
  if (!html.includes(charset)) throw Error('Missing charset before CSP');
  return html.replace(charset, charset + '<meta http-equiv="Content-Security-Policy" content="' +
    policy + '"><meta name="referrer" content="strict-origin-when-cross-origin">');
}
