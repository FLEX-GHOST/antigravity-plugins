from __future__ import annotations

import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any, Dict, Optional, Tuple, Union


def _find_browser() -> Optional[str]:
    candidates = [
        shutil.which("chrome"),
        shutil.which("chromium"),
        shutil.which("chromium-browser"),
        shutil.which("google-chrome"),
        shutil.which("msedge"),
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ]
    for c in candidates:
        if c and os.path.isfile(c):
            return c
    return None


def _parse_svg_size(svg_text: str) -> Tuple[int, int]:
    vb = re.search(r'viewBox\s*=\s*["\']([^"\']+)["\']', svg_text)
    if vb:
        parts = re.split(r"[\s,]+", vb.group(1).strip())
        if len(parts) == 4:
            try:
                w, h = float(parts[2]), float(parts[3])
                if w > 0 and h > 0:
                    return max(1, int(round(w))), max(1, int(round(h)))
            except ValueError:
                pass
    wm = re.search(r'\bwidth\s*=\s*["\']([0-9.]+)', svg_text)
    hm = re.search(r'\bheight\s*=\s*["\']([0-9.]+)', svg_text)
    if wm and hm:
        return max(1, int(round(float(wm.group(1))))), max(1, int(round(float(hm.group(1)))))
    return 512, 512


def _render_via_browser(data: bytes, out_png: str, scale: float) -> Dict[str, Any]:
    browser = _find_browser()
    if not browser:
        return {"ok": False, "error": "Neither CairoSVG nor headless Chrome/Edge is available."}

    svg_text = data.decode("utf-8", errors="replace")
    w, h = _parse_svg_size(svg_text)
    pw = max(1, int(round(w * float(scale))))
    ph = max(1, int(round(h * float(scale))))
    out_abs = str(Path(out_png).resolve())
    Path(out_abs).parent.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as td:
        svg_path = Path(td) / "input.svg"
        html_path = Path(td) / "view.html"
        svg_path.write_bytes(data)
        html_path.write_text(
            f'<!doctype html><html><head><meta charset="utf-8">'
            f'<style>html,body{{margin:0;padding:0;width:{pw}px;height:{ph}px;background:transparent;overflow:hidden;}}'
            f'img{{display:block;width:{pw}px;height:{ph}px;}}</style></head>'
            f'<body><img src="{svg_path.as_uri()}"/></body></html>',
            encoding="utf-8",
        )
        cmd = [
            browser,
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            "--hide-scrollbars",
            "--default-background-color=00000000",
            f"--window-size={pw},{ph}",
            f"--screenshot={out_abs}",
            html_path.as_uri(),
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
        if res.returncode == 0 and os.path.isfile(out_abs) and os.path.getsize(out_abs) > 0:
            return {"ok": True, "out_png": out_png, "backend": "headless-browser", "size": [pw, ph]}
        return {"ok": False, "error": "headless browser render failed", "detail": res.stderr.strip()}


def render_png(svg: Union[str, bytes], out_png: str, *, scale: float = 1.0, from_file: bool = True) -> Dict[str, Any]:
    try:
        if from_file:
            data = Path(str(svg)).read_bytes()
        else:
            data = svg if isinstance(svg, (bytes, bytearray)) else str(svg).encode("utf-8")
    except Exception as e:
        return {"ok": False, "error": f"failed to read SVG input: {e}"}

    try:
        import cairosvg
        cairosvg.svg2png(bytestring=data, write_to=out_png, scale=float(scale))
        return {"ok": True, "out_png": out_png, "backend": "cairosvg"}
    except ImportError:
        return _render_via_browser(data, out_png, scale)
    except Exception as e:
        fallback = _render_via_browser(data, out_png, scale)
        if fallback.get("ok"):
            return fallback
        return {"ok": False, "error": f"render failed: {e}"}


def diff_svgs(a_svg: str, b_svg: str, out_png: str, *, scale: float = 1.0) -> Dict[str, Any]:
    try:
        from PIL import Image, ImageChops
    except Exception as e:
        return {"ok": False, "error": "Pillow not available. Install with: pip install pillow", "detail": str(e)}

    with tempfile.TemporaryDirectory() as td:
        a_png = os.path.join(td, "a.png")
        b_png = os.path.join(td, "b.png")
        ra = render_png(a_svg, a_png, scale=scale, from_file=True)
        if not ra.get("ok"):
            return ra
        rb = render_png(b_svg, b_png, scale=scale, from_file=True)
        if not rb.get("ok"):
            return rb

        im_a = Image.open(a_png).convert("RGBA")
        im_b = Image.open(b_png).convert("RGBA")

        w = max(im_a.size[0], im_b.size[0])
        h = max(im_a.size[1], im_b.size[1])
        if im_a.size != (w, h):
            tmp = Image.new("RGBA", (w, h), (0, 0, 0, 0))
            tmp.paste(im_a, (0, 0))
            im_a = tmp
        if im_b.size != (w, h):
            tmp = Image.new("RGBA", (w, h), (0, 0, 0, 0))
            tmp.paste(im_b, (0, 0))
            im_b = tmp

        diff = ImageChops.difference(im_a, im_b)
        diff.save(out_png)

        bbox = diff.getbbox()
        changed = bbox is not None
        return {"ok": True, "out_png": out_png, "changed": changed, "bbox": bbox}
