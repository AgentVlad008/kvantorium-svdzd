import { readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join, sep } from "node:path";

// Включаем только готовые страницы сайта с проверенным каноническим адресом.
export function sitemap(site, verifiedHost) {
	return {
		name: "kvantorium-sitemap",
		hooks: {
			"astro:build:done": async ({ dir }) => {
				const root = fileURLToPath(dir);
				const files = await readdir(root, { recursive: true });
				const pages = [];
				for (const file of files.sort()) {
					if (file.split(sep).at(-1) !== "index.html") continue;
					const html = await readFile(join(root, file), "utf8");
					if (/<meta name="robots"[^>]*noindex/i.test(html)) continue;
					const href = new URL(file.split(sep).join("/").slice(0, -"index.html".length), site).href;
					if (!html.includes(`rel="canonical" href="${href}"`)) throw Error("Проверьте canonical для " + file);
					pages.push(href);
				}
				if (!pages.length) throw Error("Пустая карта сайта");
				await writeFile(join(root, "pages-list.txt"), pages.join("\n") + "\n");
				// Вебмастер проверяет отдельный домен проекта без префикса репозитория.
				const verifiedPages = pages.map(href => new URL(href.slice(site.length), verifiedHost).href);
				await writeFile(join(root, "yandex-pages.txt"), verifiedPages.join("\n") + "\n");
			},
		},
	};
}
