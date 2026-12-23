"""Разрезает листы стикерпака на отдельные SVG.

Как работает: весь лист рисуется в чёрно-белую картинку (залитые формы),
на ней ищутся отдельные «острова» — это и есть персонажи и иконки.
Каждый элемент листа (контур или группа с обрезкой) попадает в тот остров,
где лежит большая часть его пикселей. Порядок слоёв сохраняется.
Прямоугольники-границы не годятся: на тесных листах они цепляются друг
за друга, и всё склеивается в одну картинку.

Запуск (нужны svgelements, numpy, scipy, pillow — ставить во временное
окружение, не в систему):
    python split-stickers.py <лист.svg> <папка-вывода> <префикс>
"""

import copy
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from svgelements import Matrix, Move
from svgelements import Path as SvgPath

SVG_NS = "http://www.w3.org/2000/svg"
XLINK_NS = "http://www.w3.org/1999/xlink"
ET.register_namespace("", SVG_NS)
ET.register_namespace("xlink", XLINK_NS)

SCALE = 4  # пикселей на pt при растеризации
GAP = 2  # пикселей: детали ближе этого считаем одной картинкой
PAD = 2.0  # поле вокруг картинки, pt


def q(tag):
    return f"{{{SVG_NS}}}{tag}"


def to_path(el):
    """Контур с учётом transform (иначе часть деталей «улетает» с места)."""
    d = el.get("d")
    if not d:
        return None
    path = SvgPath(d)
    if el.get("transform"):
        path = path * Matrix(el.get("transform"))
        path.reify()
    return path


def path_bbox(el):
    path = to_path(el)
    return path.bbox() if path is not None else None


def intersect(a, b):
    if a is None or b is None:
        return a or b
    box = (max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3]))
    return box if box[0] < box[2] and box[1] < box[3] else None


def union(a, b):
    if a is None or b is None:
        return a or b
    return (min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]))


def unit_bbox(el, clips):
    """Граница элемента с учётом clip-path (обрезка уменьшает видимую область)."""
    if el.tag == q("path"):
        box = path_bbox(el)
    else:
        box = None
        for child in el:
            box = union(box, unit_bbox(child, clips))
    ref = el.get("clip-path", "")
    if ref.startswith("url(#"):
        clip_box = clips.get(ref[5:-1])
        box = intersect(box, clip_box) if box is not None else None
    return box


def used_clips(el):
    ids = set()
    for node in el.iter():
        ref = node.get("clip-path", "")
        if ref.startswith("url(#"):
            ids.add(ref[5:-1])
    return ids


def polygons(el):
    """Контуры элемента как многоугольники (кривые разбиты на точки), в pt."""
    for p in el.iter(q("path")):
        path = to_path(p)
        if path is None:
            continue
        for sub in path.as_subpaths():
            sub = SvgPath(sub)
            if len(sub) == 0 or all(isinstance(s, Move) for s in sub):
                continue
            pts = sub.npoint(np.linspace(0, 1, 64))
            yield [(x, y) for x, y in pts]


def draw_unit(el, box, width, height):
    """Маска элемента в пределах его границы (так учитывается clip-path).
    Возвращает (маска, x, y) — маленький кусок и его место на листе."""
    x0, y0 = max(int(box[0] * SCALE), 0), max(int(box[1] * SCALE), 0)
    x1, y1 = min(int(box[2] * SCALE) + 1, width), min(int(box[3] * SCALE) + 1, height)
    img = Image.new("1", (max(x1 - x0, 1), max(y1 - y0, 1)), 0)
    drw = ImageDraw.Draw(img)
    for poly in polygons(el):
        if len(poly) >= 3:
            drw.polygon([(x * SCALE - x0, y * SCALE - y0) for x, y in poly], fill=1)
    return np.array(img, dtype=bool), x0, y0


def main(src, out_dir, prefix):
    root = ET.parse(src).getroot()
    defs = root.find(q("defs"))
    clips = {}
    clip_nodes = {}
    if defs is not None:
        for cp in defs.findall(q("clipPath")):
            box = None
            for p in cp.iter(q("path")):
                box = union(box, path_bbox(p))
            clips[cp.get("id")] = box
            clip_nodes[cp.get("id")] = cp

    surface = root.find(q("g"))
    units = [(el, unit_bbox(el, clips)) for el in surface]
    units = [(el, box) for el, box in units if box is not None]

    # Рисуем лист, ищем острова, раздаём элементы по островам
    _, _, vw, vh = (float(v) for v in root.get("viewBox").split())
    width, height = int(vw * SCALE) + 1, int(vh * SCALE) + 1
    masks = [draw_unit(el, box, width, height) for el, box in units]
    sheet = np.zeros((height, width), dtype=bool)
    for mask, x, y in masks:
        sheet[y : y + mask.shape[0], x : x + mask.shape[1]] |= mask
    sheet = ndimage.binary_dilation(sheet, iterations=GAP)
    labels, _ = ndimage.label(sheet)

    groups = {}
    for i, (mask, x, y) in enumerate(masks):
        ids = labels[y : y + mask.shape[0], x : x + mask.shape[1]][mask]
        if ids.size == 0:  # совсем крошечный элемент — берём остров в его центре
            x0, y0, x1, y1 = units[i][1]
            cy = min(int((y0 + y1) / 2 * SCALE), height - 1)
            cx = min(int((x0 + x1) / 2 * SCALE), width - 1)
            island = labels[cy, cx]
        else:
            island = np.bincount(ids).argmax()
        groups.setdefault(island, []).append(i)

    # сверху вниз, слева направо — как читаем лист
    def group_box(idx):
        box = None
        for i in idx:
            box = union(box, units[i][1])
        return box

    ordered = sorted(groups.values(), key=lambda idx: (round(group_box(idx)[1] / 20), group_box(idx)[0]))

    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for n, idx in enumerate(ordered, 1):
        x0, y0, x1, y1 = group_box(idx)
        x0, y0, x1, y1 = x0 - PAD, y0 - PAD, x1 + PAD, y1 + PAD
        w, h = x1 - x0, y1 - y0
        svg = ET.Element(q("svg"), {"viewBox": f"{x0:.2f} {y0:.2f} {w:.2f} {h:.2f}", "width": f"{w:.2f}", "height": f"{h:.2f}"})
        need = set()
        for i in sorted(idx):  # исходный порядок = порядок слоёв
            need |= used_clips(units[i][0])
        if need:
            new_defs = ET.SubElement(svg, q("defs"))
            for cid in sorted(need):
                new_defs.append(copy.deepcopy(clip_nodes[cid]))
        for i in sorted(idx):
            svg.append(copy.deepcopy(units[i][0]))
        name = out / f"{prefix}-{n:02d}.svg"
        ET.ElementTree(svg).write(name, encoding="unicode")
        print(f"{name.name}\t{len(idx)} эл.\t{w:.0f}×{h:.0f}")


if __name__ == "__main__":
    main(*sys.argv[1:4])
