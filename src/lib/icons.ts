// Иконки из стикерпака по имени файла: icon: "lightning" → icons/lightning.svg
import type { IconName } from "./icon-names";

const files = import.meta.glob<{ default: ImageMetadata }>("../assets/illustrations/icons/*.svg", {
	eager: true,
});

const icons = Object.fromEntries(
	Object.entries(files).map(([path, mod]) => [path.split("/").pop()!.replace(".svg", ""), mod.default]),
) as Record<IconName, ImageMetadata>;

export function getIcon(name: IconName): ImageMetadata {
	return icons[name];
}
