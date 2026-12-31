import { compactAssets } from './scripts/assets.mjs';
// @ts-check
import { sitemap } from "./scripts/sitemap.mjs";
import { defineConfig } from 'astro/config';

// Адрес сайта на SourceCraft Sites: https://<организация>.sourcecraft.site/<репозиторий>/
// Поменять имена — только здесь. Внутренние ссылки в коде пишем через url() из src/lib/url.ts.
const ORG = 'svdzd';
const REPO = 'kvantorium';

// https://astro.build/config
export default defineConfig({
	integrations: [compactAssets(`/${REPO}/`), sitemap(`https://${ORG}.sourcecraft.site/${REPO}/`, `https://${REPO}--${ORG}.sourcecraft.site/`)],
	site: `https://${ORG}.sourcecraft.site`,
	base: `/${REPO}/`,
	// Статический сайт: после сборки в dist/ лежат обычные HTML/CSS-файлы, их можно положить на любой сервер.
	output: 'static',
	// Сохраняем сетку и размеры фото даже при ограничении запросов на SourceCraft.
	build: { inlineStylesheets: 'always' },
	devToolbar: { enabled: false },
	vite: {
		css: {
			preprocessorOptions: {
				scss: {
					// Bootstrap 5 пока написан на старом синтаксисе Sass — прячем лишние предупреждения.
					silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'if-function'],
					quietDeps: true,
				},
			},
		},
	},
});
