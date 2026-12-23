"""Собирает куски из split-stickers.py в итоговые картинки по illustrations.json.

Несколько кусков одного листа склеиваются в одну картинку (общая рамка,
порядок слоёв как в списке). Дальше картинки оптимизирует SVGO.

Запуск (только стандартная библиотека Python):
    python assemble-illustrations.py <папка-с-кусками> <папка-вывода>
"""

import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

SVG_NS = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG_NS)
ET.register_namespace("xlink", "http://www.w3.org/1999/xlink")


def q(tag):
    return f"{{{SVG_NS}}}{tag}"


def main(raw_dir, out_dir):
    manifest = json.loads((Path(__file__).parent / "illustrations.json").read_text(encoding="utf-8"))
    rotate = manifest.get("_rotate", {})
    for target, pieces in manifest.items():
        if target.startswith("_"):
            continue
        roots = [ET.parse(Path(raw_dir) / f"{p}.svg").getroot() for p in pieces]
        boxes = [[float(v) for v in r.get("viewBox").split()] for r in roots]
        x0 = min(b[0] for b in boxes)
        y0 = min(b[1] for b in boxes)
        x1 = max(b[0] + b[2] for b in boxes)
        y1 = max(b[1] + b[3] for b in boxes)
        w, h = x1 - x0, y1 - y0

        svg = ET.Element(q("svg"), {"viewBox": f"{x0:.2f} {y0:.2f} {w:.2f} {h:.2f}", "width": f"{w:.2f}", "height": f"{h:.2f}"})
        defs = ET.Element(q("defs"))
        for r in roots:
            for child in r:
                if child.tag == q("defs"):
                    defs.extend(list(child))
                else:
                    svg.append(child)
        if target in rotate:
            # Перевернуть содержимое вокруг центра рамки (рамка остаётся той же для 180°)
            g = ET.Element(q("g"), {"transform": f"rotate({rotate[target]} {x0 + w / 2:.2f} {y0 + h / 2:.2f})"})
            g.extend(list(svg))
            svg[:] = [g]
        if len(defs):
            svg.insert(0, defs)

        dest = Path(out_dir) / target
        dest.parent.mkdir(parents=True, exist_ok=True)
        ET.ElementTree(svg).write(dest, encoding="unicode")
        print(target)


if __name__ == "__main__":
    main(*sys.argv[1:3])
