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
        writeFileSync(path, html);
      }
    }
  }};
}
