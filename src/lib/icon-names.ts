// Имена иконок (файлы в assets/illustrations/icons без .svg).
// Отдельный файл без импортов картинок — его читает content.config.ts.
// Добавили иконку в папку — допишите имя сюда.
export const iconNames = [
	"adjustable-wrench",
	"bolt",
	"book",
	"checkmark",
	"circuit",
	"gear",
	"gear-red",
	"gear-small",
	"globe",
	"lightning",
	"multimeter",
	"nut",
	"paperclip",
	"pencil-brush",
	"screw",
	"screwdriver",
	"set-square",
	"speedometer",
	"stopwatch",
	"train",
	"wrench",
] as const;

export type IconName = (typeof iconNames)[number];
