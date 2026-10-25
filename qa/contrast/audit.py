import json
import re
import sys
from pathlib import Path
from statistics import median

from PIL import Image


def parse_color(value):
    match = re.match(r"rgba?\(([^)]+)\)", value)
    if not match:
        return None
    parts = [float(part.strip()) for part in match.group(1).split(",")]
    if len(parts) < 3:
        return None
    alpha = parts[3] if len(parts) > 3 else 1.0
    return tuple(parts[:3]), alpha


def luminance(rgb):
    channels = [channel / 255 for channel in rgb]
    linear = [
        channel / 12.92 if channel <= 0.03928 else ((channel + 0.055) / 1.055) ** 2.4
        for channel in channels
    ]
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]


def contrast(a, b):
    lighter, darker = sorted([luminance(a), luminance(b)], reverse=True)
    return (lighter + 0.05) / (darker + 0.05)


def audit(image_path, elements_path):
    elements = json.loads(Path(elements_path).read_text(encoding="utf-8"))
    image = Image.open(image_path).convert("RGB")
    width, height = image.size

    findings = []
    checked = 0
    for element in elements:
        parsed = parse_color(element["color"])
        if not parsed:
            continue
        foreground, alpha = parsed
        if alpha < 0.1:
            continue

        x0 = max(0, int(element["x"]) + 2)
        y0 = max(0, int(element["y"]) + 2)
        x1 = min(width - 1, int(element["x"] + element["w"]) - 2)
        y1 = min(height - 1, int(element["y"] + element["h"]) - 2)
        if x1 <= x0 or y1 <= y0:
            continue

        samples = []
        for fy in (0.2, 0.5, 0.8):
            for fx in (0.1, 0.3, 0.5, 0.7, 0.9):
                px = int(x0 + (x1 - x0) * fx)
                py = int(y0 + (y1 - y0) * fy)
                samples.append(image.getpixel((px, py)))
        background = tuple(int(median(sample[i] for sample in samples)) for i in range(3))
        if alpha < 1:
            foreground = tuple(
                foreground[i] * alpha + background[i] * (1 - alpha) for i in range(3)
            )

        ratio = contrast(foreground, background)
        large = element["fontSize"] >= 24 or (
            element["fontSize"] >= 18.66 and int(element["fontWeight"]) >= 700
        )
        required = 3.0 if large else 4.5
        checked += 1
        if ratio < required:
            findings.append(
                {
                    "text": element["text"],
                    "selector": element["selector"],
                    "fontSize": element["fontSize"],
                    "foreground": element["color"],
                    "background": background,
                    "ratio": round(ratio, 2),
                    "required": required,
                }
            )
    return checked, findings


def main(prefix):
    checked_total = 0
    failures = 0
    for image_path in sorted(Path("qa/contrast").glob(f"{prefix}*.png")):
        elements_path = image_path.with_suffix(".json")
        if not elements_path.exists():
            continue
        checked, findings = audit(image_path, elements_path)
        checked_total += checked
        failures += len(findings)
        print(f"\n{image_path.name}: {checked} teks diperiksa, {len(findings)} gagal")
        for finding in sorted(findings, key=lambda item: item["ratio"]):
            print(
                f"  {finding['ratio']:.2f}:1 (min {finding['required']}) "
                f"{finding['fontSize']}px {finding['selector']} — {finding['text']!r}"
            )
            print(
                f"    fg={finding['foreground']} bg={finding['background']}"
            )
    print(f"\nTotal: {checked_total} teks diperiksa, {failures} kontras gagal")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "")
