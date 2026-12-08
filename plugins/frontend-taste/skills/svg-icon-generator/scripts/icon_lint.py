import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path


def strip_ns(tag: str) -> str:
    return tag.split("}", 1)[1] if "}" in tag else tag


def parse_float(val: str | None) -> float | None:
    if val is None:
        return None
    cleaned = val.strip().rstrip("px")
    try:
        return float(cleaned)
    except ValueError:
        return None


def lint_icon(path: Path) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []
    raw = path.read_text(encoding="utf-8", errors="replace")

    try:
        root = ET.fromstring(raw)
    except ET.ParseError as exc:
        return [f"invalid XML: {exc}"], warnings

    if strip_ns(root.tag) != "svg":
        return [f"root tag must be <svg>, got <{strip_ns(root.tag)}>"], warnings

    vb = root.attrib.get("viewBox", "").strip()
    vb_nums: list[float] = []
    if not vb:
        errors.append("missing required viewBox attribute")
    else:
        parts = re.split(r"[\s,]+", vb)
        if len(parts) != 4:
            errors.append(f"viewBox must have 4 numbers, got '{vb}'")
        else:
            try:
                vb_nums = [float(p) for p in parts]
                if vb_nums[2] <= 0 or vb_nums[3] <= 0:
                    errors.append(f"viewBox width/height must be positive: '{vb}'")
                elif abs(vb_nums[2] - vb_nums[3]) > 1e-6:
                    warnings.append(f"non-square viewBox '{vb}' (UI icons should be square)")
                if vb_nums != [0.0, 0.0, 24.0, 24.0]:
                    warnings.append(f"viewBox is '{vb}' (Lucide/Tabler standard is '0 0 24 24')")
            except ValueError:
                errors.append(f"non-numeric viewBox '{vb}'")

    has_aria_hidden = root.attrib.get("aria-hidden") == "true"
    has_role_img = root.attrib.get("role") == "img"
    has_title = any(strip_ns(el.tag) == "title" and (el.text or "").strip() for el in root.iter())
    if not has_aria_hidden and not (has_role_img and has_title):
        warnings.append("add aria-hidden='true' (decorative) or role='img' + <title> (semantic)")

    stroke_widths: set[str] = set()
    hardcoded_colors: set[str] = set()
    long_decimals = 0
    is_stroke_icon = root.attrib.get("stroke") not in (None, "none", "")

    for el in root.iter():
        tag = strip_ns(el.tag)
        if tag == "script":
            errors.append("forbidden <script> element inside SVG icon")
        if tag == "image":
            errors.append("forbidden embedded raster <image> inside SVG icon")
        if tag == "text":
            warnings.append("live <text> element found; convert glyph shapes to paths")
        if tag == "filter":
            warnings.append("<filter> element in UI icon harms scaling and GPU cost")

        for attr, val in el.attrib.items():
            aname = strip_ns(attr)
            if aname.lower().startswith("on"):
                errors.append(f"forbidden inline event handler '{aname}' on <{tag}>")
            if aname == "stroke-width":
                stroke_widths.add(val.strip())
            if aname == "stroke" and val.strip() not in ("none", "currentColor", "inherit"):
                is_stroke_icon = True
                if not val.strip().startswith("url("):
                    hardcoded_colors.add(val.strip())
            if aname == "fill" and val.strip() not in ("none", "currentColor", "inherit"):
                if not val.strip().startswith("url("):
                    hardcoded_colors.add(val.strip())
            if aname in ("d", "points", "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry", "width", "height"):
                long_decimals += len(re.findall(r"\d+\.\d{3,}", val))

        if vb_nums == [0.0, 0.0, 24.0, 24.0]:
            half_sw = (parse_float(el.attrib.get("stroke-width") or root.attrib.get("stroke-width")) or 0.0) / 2.0
            pad = 1.0
            if tag == "rect":
                x = parse_float(el.attrib.get("x")) or 0.0
                y = parse_float(el.attrib.get("y")) or 0.0
                w = parse_float(el.attrib.get("width")) or 0.0
                h = parse_float(el.attrib.get("height")) or 0.0
                if x - half_sw < pad - 0.01 or y - half_sw < pad - 0.01 or x + w + half_sw > 24 - pad + 0.01 or y + h + half_sw > 24 - pad + 0.01:
                    warnings.append(f"<rect> violates 1px safe zone (stroke edge outside [1..23])")
            elif tag == "circle":
                cx = parse_float(el.attrib.get("cx")) or 0.0
                cy = parse_float(el.attrib.get("cy")) or 0.0
                r = parse_float(el.attrib.get("r")) or 0.0
                if cx - r - half_sw < pad - 0.01 or cy - r - half_sw < pad - 0.01 or cx + r + half_sw > 24 - pad + 0.01 or cy + r + half_sw > 24 - pad + 0.01:
                    warnings.append("<circle> violates 1px safe zone (stroke edge outside [1..23])")

    if len(stroke_widths) > 1:
        warnings.append(f"mixed stroke-width values: {sorted(stroke_widths)}")
    if is_stroke_icon:
        cap = root.attrib.get("stroke-linecap")
        join = root.attrib.get("stroke-linejoin")
        if cap != "round":
            warnings.append(f"root stroke-linecap is '{cap or 'unset'}' (standard: 'round')")
        if join != "round":
            warnings.append(f"root stroke-linejoin is '{join or 'unset'}' (standard: 'round')")
    if hardcoded_colors:
        warnings.append(f"hardcoded colors {sorted(hardcoded_colors)}; prefer currentColor for UI icons")
    if long_decimals > 0:
        warnings.append(f"{long_decimals} coordinate(s) exceed 2 decimal places; run svgo --precision=1 --multipass")

    return errors, warnings


def main(argv: list[str]) -> int:
    if len(argv) < 2:
        print("usage: python icon_lint.py <icon.svg> [more.svg ...]", file=sys.stderr)
        return 2
    total_errors = 0
    for arg in argv[1:]:
        p = Path(arg)
        if not p.is_file():
            print(f"FAIL {arg}: file not found")
            total_errors += 1
            continue
        errors, warnings = lint_icon(p)
        status = "FAIL" if errors else ("WARN" if warnings else "PASS")
        print(f"{status} {p} ({p.stat().st_size} B) — {len(errors)} error(s), {len(warnings)} warning(s)")
        for e in errors:
            print(f"  ERROR: {e}")
        for w in warnings:
            print(f"  WARN:  {w}")
        total_errors += len(errors)
    return 1 if total_errors else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
