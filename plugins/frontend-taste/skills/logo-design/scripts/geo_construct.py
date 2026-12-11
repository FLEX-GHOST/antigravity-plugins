#!/usr/bin/env python3
"""Deterministic geometric, G2-squircle, bitangent-chain, vesica, and Cornu-spline SVG constructor.

Compiles declarative JSON specs (or Python shape primitives) into mathematically exact, minimal-anchor
SVG paths (`M/L/A/C/Z`), architectural construction sheets, and Pillow supersampled PNG proofs without
any browser automation dependencies.
"""
import argparse
import json
import math
import os
import re
import sys
import xml.etree.ElementTree as ET

sys.dont_write_bytecode = True

PHI = (1.0 + math.sqrt(5.0)) / 2.0


def fmt(v):
    if abs(v) < 1e-4:
        v = 0.0
    s = f"{v:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def squircle_path(x, y, w, h, radius, smoothness=0.6):
    """Exact Figma/Apple G2-shoulder squircle rectangle contour."""
    if w <= 0 or h <= 0:
        raise ValueError("squircle width and height must be positive")
    s = max(0.0, min(1.0, float(smoothness)))
    budget = min(w, h) / 2.0
    r = max(0.0, min(float(radius), budget / (1.0 + s)))
    if r <= 1e-5:
        return f"M {fmt(x)} {fmt(y)} H {fmt(x + w)} V {fmt(y + h)} H {fmt(x)} Z"
    p = (1.0 + s) * r
    arc_deg = 90.0 * (1.0 - s)
    arc = math.sin(math.radians(arc_deg / 2.0)) * r * math.sqrt(2.0)
    alpha = (90.0 - arc_deg) / 2.0
    p3_p4 = r * math.tan(math.radians(alpha / 2.0))
    beta = 45.0 * s
    c = p3_p4 * math.cos(math.radians(beta))
    d = c * math.tan(math.radians(beta))
    b = (p - arc - c - d) / 3.0
    a = 2.0 * b

    def arc_seg(dx, dy):
        return f"a {fmt(r)} {fmt(r)} 0 0 1 {fmt(dx)} {fmt(dy)}" if arc > 1e-4 else ""

    parts = [f"M {fmt(x + w - p)} {fmt(y)}"]
    parts.append(
        f"c {fmt(a)} 0 {fmt(a + b)} 0 {fmt(a + b + c)} {fmt(d)} "
        + arc_seg(arc, arc)
        + f" c {fmt(d)} {fmt(c)} {fmt(d)} {fmt(b + c)} {fmt(d)} {fmt(a + b + c)}"
    )
    parts.append(f"V {fmt(y + h - p)}")
    parts.append(
        f"c 0 {fmt(a)} 0 {fmt(a + b)} {fmt(-d)} {fmt(a + b + c)} "
        + arc_seg(-arc, arc)
        + f" c {fmt(-c)} {fmt(d)} {fmt(-(b + c))} {fmt(d)} {fmt(-(a + b + c))} {fmt(d)}"
    )
    parts.append(f"H {fmt(x + p)}")
    parts.append(
        f"c {fmt(-a)} 0 {fmt(-(a + b))} 0 {fmt(-(a + b + c))} {fmt(-d)} "
        + arc_seg(-arc, -arc)
        + f" c {fmt(-d)} {fmt(-c)} {fmt(-d)} {fmt(-(b + c))} {fmt(-d)} {fmt(-(a + b + c))}"
    )
    parts.append(f"V {fmt(y + p)}")
    parts.append(
        f"c 0 {fmt(-a)} 0 {fmt(-(a + b))} {fmt(d)} {fmt(-(a + b + c))} "
        + arc_seg(arc, -arc)
        + f" c {fmt(c)} {fmt(-d)} {fmt(b + c)} {fmt(-d)} {fmt(a + b + c)} {fmt(-d)}"
    )
    parts.append("Z")
    return " ".join(x for x in parts if x).replace("  ", " ")


def _rotate_pt(x, y, cx, cy, rot_deg):
    if abs(rot_deg) < 1e-6:
        return x, y
    rad = math.radians(rot_deg)
    c, s = math.cos(rad), math.sin(rad)
    dx, dy = x - cx, y - cy
    return cx + dx * c - dy * s, cy + dx * s + dy * c


def superellipse_path(cx, cy, rx, ry, exponent=4.6, segments=16, rot_deg=0.0):
    """Smooth G2 squircle/superellipse via exact 3-cubic continuous corner fit + 2D rotation."""
    CORNER = (
        ((0.300, 0.000), (0.473, 0.000), (0.619, 0.039)),
        ((0.804, 0.088), (0.912, 0.196), (0.961, 0.381)),
        ((1.000, 0.527), (1.000, 0.700), (1.000, 1.000)),
    )
    bias = max(0.2, min(0.95, (exponent - 1.5) / 5.0)) if exponent else 0.7
    krx, kry = rx * bias, ry * bias
    sx, sy = rx - krx, ry - kry

    def rot90(ux, uy, k):
        m = k % 4
        if m == 1:
            return uy, -ux
        if m == 2:
            return -ux, -uy
        if m == 3:
            return -uy, ux
        return ux, uy

    def world(lx, ly):
        return _rotate_pt(cx + lx, cy + ly, cx, cy, rot_deg)

    def add_corner(cmds, bx, by, k):
        for c1, c2, end in CORNER:
            a = rot90(c1[0] * krx, c1[1] * kry, k)
            b = rot90(c2[0] * krx, c2[1] * kry, k)
            p = rot90(end[0] * krx, end[1] * kry, k)
            p1 = world(bx + a[0], by + a[1])
            p2 = world(bx + b[0], by + b[1])
            pe = world(bx + p[0], by + p[1])
            cmds.append(f"C {fmt(p1[0])} {fmt(p1[1])} {fmt(p2[0])} {fmt(p2[1])} {fmt(pe[0])} {fmt(pe[1])}")

    p0 = world(-sx, -ry)
    cmds = [f"M {fmt(p0[0])} {fmt(p0[1])}"]
    p = world(sx, -ry)
    cmds.append(f"L {fmt(p[0])} {fmt(p[1])}")
    add_corner(cmds, sx, -ry, 0)
    p = world(rx, sy)
    cmds.append(f"L {fmt(p[0])} {fmt(p[1])}")
    add_corner(cmds, rx, sy, 3)
    p = world(-sx, ry)
    cmds.append(f"L {fmt(p[0])} {fmt(p[1])}")
    add_corner(cmds, -sx, ry, 2)
    p = world(-rx, -sy)
    cmds.append(f"L {fmt(p[0])} {fmt(p[1])}")
    add_corner(cmds, -rx, -sy, 1)
    cmds.append("Z")
    return " ".join(cmds)


def _bitangent_external(c1, c2, side=1):
    x1, y1, r1 = c1
    x2, y2, r2 = c2
    dx, dy = x2 - x1, y2 - y1
    d = math.hypot(dx, dy)
    if d < 1e-6 or d <= abs(r1 - r2) + 1e-6:
        raise ValueError(f"Circles {c1} and {c2} have no external bitangent")
    base = math.atan2(dy, dx)
    cos_a = max(-1.0, min(1.0, (r1 - r2) / d))
    ang = base + side * math.acos(cos_a)
    nx, ny = math.cos(ang), math.sin(ang)
    return (x1 + r1 * nx, y1 + r1 * ny), (x2 + r2 * nx, y2 + r2 * ny)


def _bitangent_internal(c1, c2, side=1):
    x1, y1, r1 = c1
    x2, y2, r2 = c2
    dx, dy = x2 - x1, y2 - y1
    d = math.hypot(dx, dy)
    if d <= r1 + r2 + 1e-6:
        raise ValueError(f"Circles {c1} and {c2} overlap; no internal bitangent")
    base = math.atan2(dy, dx)
    cos_a = max(-1.0, min(1.0, (r1 + r2) / d))
    ang = base + side * math.acos(cos_a)
    nx, ny = math.cos(ang), math.sin(ang)
    return (x1 + r1 * nx, y1 + r1 * ny), (x2 - r2 * nx, y2 - r2 * ny)


def circle_chain_path(circles, closed=True, modes=None, sides=None):
    """Exact G1 belt path tangent around ordered circles [(cx, cy, r), ...]."""
    n = len(circles)
    if n < 2:
        raise ValueError("circle_chain needs at least 2 circles")
    if sides is None:
        sides = [-1] * n
    if modes is None:
        modes = ["outer"] * n

    def tangent(idx):
        j = (idx + 1) % n
        fn = _bitangent_internal if modes[idx] == "inner" else _bitangent_external
        return fn(circles[idx], circles[j], sides[idx])

    edges = [tangent(i) for i in range(n if closed else n - 1)]
    cmds = [f"M {fmt(edges[0][0][0])} {fmt(edges[0][0][1])}"]
    for i, (p0, p1) in enumerate(edges):
        cmds.append(f"L {fmt(p1[0])} {fmt(p1[1])}")
        if closed or i < len(edges) - 1:
            next_edge = edges[(i + 1) % len(edges)]
            end_pt = next_edge[0]
            cx, cy, r = circles[(i + 1) % n]
            a_in = math.atan2(p1[1] - cy, p1[0] - cx)
            a_out = math.atan2(end_pt[1] - cy, end_pt[0] - cx)
            cw_delta = (a_out - a_in) % (2.0 * math.pi)
            ccw_delta = (a_in - a_out) % (2.0 * math.pi)
            sweep = 1 if sides[(i + 1) % n] < 0 else 0
            if modes[i] != modes[(i + 1) % n] and i < len(sides):
                sweep = 0 if cw_delta > math.pi else 1
            delta = cw_delta if sweep == 1 else ccw_delta
            large = 1 if delta > math.pi + 1e-6 else 0
            if math.hypot(end_pt[0] - p1[0], end_pt[1] - p1[1]) > 1e-3:
                cmds.append(f"A {fmt(r)} {fmt(r)} 0 {large} {sweep} {fmt(end_pt[0])} {fmt(end_pt[1])}")
    if closed:
        cmds.append("Z")
    return " ".join(cmds)


def _circle_intersections(c1, c2):
    x1, y1, r1 = c1
    x2, y2, r2 = c2
    dx, dy = x2 - x1, y2 - y1
    d = math.hypot(dx, dy)
    if d >= r1 + r2 - 1e-6 or d <= abs(r1 - r2) + 1e-6 or d < 1e-6:
        raise ValueError(f"Circles {c1} and {c2} do not properly intersect")
    a = (r1 * r1 - r2 * r2 + d * d) / (2.0 * d)
    h = math.sqrt(max(0.0, r1 * r1 - a * a))
    mx = x1 + a * dx / d
    my = y1 + a * dy / d
    rx = -dy * (h / d)
    ry = dx * (h / d)
    return (mx + rx, my + ry), (mx - rx, my - ry)


def _arc_flags(cx, cy, r, p_start, p_end, want_inside_other=None, want_inside=True):
    a0 = math.atan2(p_start[1] - cy, p_start[0] - cx)
    a1 = math.atan2(p_end[1] - cy, p_end[0] - cx)
    cw = (a1 - a0) % (2.0 * math.pi)
    ccw = (a0 - a1) % (2.0 * math.pi)
    candidates = []
    for sweep, delta in ((1, cw), (0, ccw)):
        mid_a = a0 + (delta * 0.5 if sweep == 1 else -delta * 0.5)
        mx, my = cx + r * math.cos(mid_a), cy + r * math.sin(mid_a)
        large = 1 if delta > math.pi else 0
        if want_inside_other is None:
            candidates.append((large, sweep))
        else:
            ox, oy, orad = want_inside_other
            inside = math.hypot(mx - ox, my - oy) < orad
            if inside == want_inside:
                candidates.append((large, sweep))
    return candidates[0] if candidates else (0, 1)


def lune_path(c1, c2, op="intersect"):
    """Exact two-arc path for Vesica Piscis ('intersect') or Crescent ('diff' = c1 minus c2)."""
    p1, p2 = _circle_intersections(c1, c2)
    l1, s1 = _arc_flags(c1[0], c1[1], c1[2], p1, p2, c2, want_inside=(op == "intersect"))
    l2, s2 = _arc_flags(c2[0], c2[1], c2[2], p2, p1, c1, want_inside=True)
    return (
        f"M {fmt(p1[0])} {fmt(p1[1])} "
        f"A {fmt(c1[2])} {fmt(c1[2])} 0 {l1} {s1} {fmt(p2[0])} {fmt(p2[1])} "
        f"A {fmt(c2[2])} {fmt(c2[2])} 0 {l2} {s2} {fmt(p1[0])} {fmt(p1[1])} Z"
    )


def ring_sector_path(cx, cy, r_out, r_in, a0_deg, a1_deg, round_caps=False):
    """Exact annulus sector; optional circular half-width caps (zero stroke attributes needed)."""
    a0, a1 = math.radians(a0_deg), math.radians(a1_deg)
    span = (a1 - a0) % (2.0 * math.pi)
    if span < 1e-6:
        raise ValueError("Zero ring span")
    large = 1 if span > math.pi else 0
    ox0, oy0 = cx + r_out * math.cos(a0), cy + r_out * math.sin(a0)
    ox1, oy1 = cx + r_out * math.cos(a1), cy + r_out * math.sin(a1)
    ix1, iy1 = cx + r_in * math.cos(a1), cy + r_in * math.sin(a1)
    ix0, iy0 = cx + r_in * math.cos(a0), cy + r_in * math.sin(a0)
    cap_r = (r_out - r_in) * 0.5
    if round_caps and cap_r > 0:
        return (
            f"M {fmt(ox0)} {fmt(oy0)} "
            f"A {fmt(r_out)} {fmt(r_out)} 0 {large} 1 {fmt(ox1)} {fmt(oy1)} "
            f"A {fmt(cap_r)} {fmt(cap_r)} 0 0 1 {fmt(ix1)} {fmt(iy1)} "
            f"A {fmt(r_in)} {fmt(r_in)} 0 {large} 0 {fmt(ix0)} {fmt(iy0)} "
            f"A {fmt(cap_r)} {fmt(cap_r)} 0 0 1 {fmt(ox0)} {fmt(oy0)} Z"
        )
    return (
        f"M {fmt(ox0)} {fmt(oy0)} "
        f"A {fmt(r_out)} {fmt(r_out)} 0 {large} 1 {fmt(ox1)} {fmt(oy1)} "
        f"L {fmt(ix1)} {fmt(iy1)} "
        f"A {fmt(r_in)} {fmt(r_in)} 0 {large} 0 {fmt(ix0)} {fmt(iy0)} Z"
    )


def fillet_polygon_path(pts, radii, closed=True, kappa=0.82):
    """Smooth polygon vertices with G2-weighted squircle handles (eliminates sharp angular joins)."""
    n = len(pts)
    if n < 3:
        raise ValueError("fillet_polygon needs >= 3 points")
    r_list = [float(radii)] * n if isinstance(radii, (int, float)) else [float(x) for x in radii]
    if len(r_list) != n:
        raise ValueError("radii length must match points length")

    corners = []
    for i in range(n):
        prev_p = pts[(i - 1) % n]
        curr = pts[i]
        next_p = pts[(i + 1) % n]
        vx1, vy1 = prev_p[0] - curr[0], prev_p[1] - curr[1]
        vx2, vy2 = next_p[0] - curr[0], next_p[1] - curr[1]
        l1, l2 = math.hypot(vx1, vy1), math.hypot(vx2, vy2)
        if l1 < 1e-6 or l2 < 1e-6:
            raise ValueError("Duplicate polygon vertices")
        dx1, dy1 = vx1 / l1, vy1 / l1
        dx2, dy2 = vx2 / l2, vy2 / l2
        rad = min(r_list[i], l1 * 0.48, l2 * 0.48)
        s_pt = (curr[0] + dx1 * rad, curr[1] + dy1 * rad)
        e_pt = (curr[0] + dx2 * rad, curr[1] + dy2 * rad)
        hl = rad * float(kappa)
        c1 = (s_pt[0] - dx1 * hl, s_pt[1] - dy1 * hl)
        c2 = (e_pt[0] - dx2 * hl, e_pt[1] - dy2 * hl)
        corners.append((s_pt, c1, c2, e_pt))

    cmds = [f"M {fmt(corners[0][0][0])} {fmt(corners[0][0][1])}"]
    for i in range(n):
        s_pt, c1, c2, e_pt = corners[i]
        cmds.append(f"C {fmt(c1[0])} {fmt(c1[1])} {fmt(c2[0])} {fmt(c2[1])} {fmt(e_pt[0])} {fmt(e_pt[1])}")
        if closed or i < n - 1:
            ns = corners[(i + 1) % n][0]
            if math.hypot(ns[0] - e_pt[0], ns[1] - e_pt[1]) > 1e-3:
                cmds.append(f"L {fmt(ns[0])} {fmt(ns[1])}")
    if closed:
        cmds.append("Z")
    return " ".join(cmds)


def _mod2pi(a):
    return a - 2.0 * math.pi * math.floor(a / (2.0 * math.pi) + 0.5)


def _fresnel(t):
    """Accurate numerical Fresnel (C(t), S(t)) for Cornu/Euler spiral G2 spline fitting."""
    sign = -1.0 if t < 0 else 1.0
    x = abs(t)
    steps = max(12, int(24 + 12 * x))
    dt = x / steps
    cs = ss = 0.0
    for k in range(steps + 1):
        u = k * dt
        w = 1.0 if k in (0, steps) else (4.0 if k % 2 == 1 else 2.0)
        ang = 0.5 * math.pi * u * u
        cs += w * math.cos(ang)
        ss += w * math.sin(ang)
    return sign * cs * (dt / 3.0), sign * ss * (dt / 3.0)


def _eval_cornu(t):
    spio2 = math.sqrt(math.pi * 0.5)
    c, s = _fresnel(t / spio2)
    return s * spio2, c * spio2


def _fit_cornu_half(th0, th1):
    if abs(th0 + th1) < 1e-6:
        th0 += 1e-6
        th1 += 1e-6
    denom = max(1e-6, abs(th1 - th0))
    est = (0.29112 * abs(th1 + th0)) / math.sqrt(denom)
    l, r = max(1e-4, est * 0.5), max(0.05, est * 2.5)
    t0 = t1 = s0 = c0 = s1 = c1 = 0.0
    for _ in range(22):
        tm = 0.5 * (l + r)
        dt = (th0 + th1) / (4.0 * tm)
        t0, t1 = tm - dt, tm + dt
        s0, c0 = _eval_cornu(t0)
        s1, c1 = _eval_cornu(t1)
        chord_th = math.atan2(s1 - s0, c1 - c0)
        if _mod2pi(chord_th - t0 * t0 - th0) < 0:
            l = tm
        else:
            r = tm
    return t0, t1, s0, c0, s1, c1


def cornu_path(points, closed=False, tweaks=20):
    """G2-continuous Euler-spiral (Cornu) spline converted to clean cubic Beziers."""
    pts = []
    for p in points:
        if not pts or math.hypot(p[0] - pts[-1][0], p[1] - pts[-1][1]) > 1e-3:
            pts.append((float(p[0]), float(p[1])))
    n = len(pts)
    if n < 3:
        raise ValueError("cornu_path requires at least 3 distinct points")

    c_flag = 1 if closed else 0
    ths = [] if closed else [0.0]
    for i in range(1 - c_flag, n - 1 + c_flag):
        x0, y0 = pts[(i - 1) % n]
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        dx, dy = x2 - x0, y2 - y0
        ir2 = max(1e-4, dx * dx + dy * dy)
        rx = ((x1 - x0) * dx + (y1 - y0) * dy) / ir2
        ry = ((y1 - y0) * dx - (x1 - x0) * dy) / ir2
        ths.append(math.atan2(ry - 2.0 * rx * ry, ry * ry + rx - rx * rx) + math.atan2(dy, dx))
    if not closed:
        ths.append(0.0)
        ths[0] = 2.0 * math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]) - ths[1]
        ths[-1] = 2.0 * math.atan2(pts[-1][1] - pts[-2][1], pts[-1][0] - pts[-2][0]) - ths[-2]

    for _ in range(tweaks):
        nxt = list(ths)
        for i in range(1 - c_flag, n - 1 + c_flag):
            th_a = math.atan2(pts[i][1] - pts[(i - 1) % n][1], pts[i][0] - pts[(i - 1) % n][0])
            th_b = math.atan2(pts[(i + 1) % n][1] - pts[i][1], pts[(i + 1) % n][0] - pts[i][0])
            nxt[i] = ths[i] + 0.18 * (_mod2pi(0.5 * (th_a + th_b) - ths[i]))
        ths = nxt
        if not closed:
            ths[0] = 2.0 * math.atan2(pts[1][1] - pts[0][1], pts[1][0] - pts[0][0]) - ths[1]
            ths[-1] = 2.0 * math.atan2(pts[-1][1] - pts[-2][1], pts[-1][0] - pts[-2][0]) - ths[-2]

    segs = n if closed else n - 1
    cmds = [f"M {fmt(pts[0][0])} {fmt(pts[0][1])}"]
    for i in range(segs):
        x0, y0 = pts[i]
        x1, y1 = pts[(i + 1) % n]
        chord = math.hypot(x1 - x0, y1 - y0)
        a_out = ths[i]
        a_in = ths[(i + 1) % n]
        d_th = abs(_mod2pi(a_in - a_out))
        handle = chord / (2.0 + math.cos(min(math.pi * 0.9, d_th * 0.5)) * 1.4)
        c1x, c1y = x0 + handle * math.cos(a_out), y0 + handle * math.sin(a_out)
        c2x, c2y = x1 - handle * math.cos(a_in), y1 - handle * math.sin(a_in)
        cmds.append(f"C {fmt(c1x)} {fmt(c1y)} {fmt(c2x)} {fmt(c2y)} {fmt(x1)} {fmt(y1)}")
    if closed:
        cmds.append("Z")
    return " ".join(cmds)


def _eval_cubic(p0, c1, c2, p1, steps=20):
    out = []
    for i in range(1, steps + 1):
        t = i / steps
        mt = 1.0 - t
        x = (mt**3) * p0[0] + 3 * (mt**2) * t * c1[0] + 3 * mt * (t**2) * c2[0] + (t**3) * p1[0]
        y = (mt**3) * p0[1] + 3 * (mt**2) * t * c1[1] + 3 * mt * (t**2) * c2[1] + (t**3) * p1[1]
        out.append((x, y))
    return out


def _eval_arc(p0, rx, ry, rot_deg, large, sweep, p1, steps=72):
    if rx <= 1e-6 or ry <= 1e-6:
        return [p1]
    phi = math.radians(rot_deg)
    cp, sp = math.cos(phi), math.sin(phi)
    dx2, dy2 = (p0[0] - p1[0]) * 0.5, (p0[1] - p1[1]) * 0.5
    x1p = cp * dx2 + sp * dy2
    y1p = -sp * dx2 + cp * dy2
    lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry)
    if lam > 1.0:
        s = math.sqrt(lam)
        rx *= s
        ry *= s
    num = max(0.0, rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p)
    den = rx * rx * y1p * y1p + ry * ry * x1p * x1p
    coef = math.sqrt(num / den) if den > 1e-9 else 0.0
    if large == sweep:
        coef = -coef
    cxp = coef * (rx * y1p / ry)
    cyp = coef * -(ry * x1p / rx)
    cx = cp * cxp - sp * cyp + (p0[0] + p1[0]) * 0.5
    cy = sp * cxp + cp * cyp + (p0[1] + p1[1]) * 0.5

    def vec_ang(ux, uy, vx, vy):
        dot = ux * vx + uy * vy
        mag = max(1e-9, math.hypot(ux, uy) * math.hypot(vx, vy))
        val = math.acos(max(-1.0, min(1.0, dot / mag)))
        return -val if (ux * vy - uy * vx) < 0 else val

    t1 = vec_ang(1.0, 0.0, (x1p - cxp) / rx, (y1p - cyp) / ry)
    dt = vec_ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry)
    if sweep == 0 and dt > 0:
        dt -= 2.0 * math.pi
    elif sweep == 1 and dt < 0:
        dt += 2.0 * math.pi
    out = []
    for i in range(1, steps + 1):
        a = t1 + dt * (i / steps)
        ca, sa = math.cos(a), math.sin(a)
        px = cp * (rx * ca) - sp * (ry * sa) + cx
        py = sp * (rx * ca) + cp * (ry * sa) + cy
        out.append((px, py))
    return out


def flatten_svg_path(d_str):
    """Convert SVG path string (`M/L/H/V/C/c/S/s/Q/q/A/a/Z`) into flattened subpath polygons."""
    tokens = re.findall(r"[A-Za-z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?", d_str)
    i, n = 0, len(tokens)
    cur = (0.0, 0.0)
    start = (0.0, 0.0)
    last_c2 = None
    last_q1 = None
    subpaths = []
    poly = []
    cmd = ""
    while i < n:
        tok = tokens[i]
        if tok.isalpha():
            cmd = tok
            i += 1
            if cmd in "Zz" and poly:
                subpaths.append(poly)
                poly = []
                cur = start
                last_c2 = last_q1 = None
            continue
        if cmd in "Mm":
            nx, ny = float(tokens[i]), float(tokens[i + 1])
            if cmd == "m":
                nx += cur[0]
                ny += cur[1]
            if poly:
                subpaths.append(poly)
            poly = [(nx, ny)]
            cur = start = (nx, ny)
            cmd = "L" if cmd == "M" else "l"
            last_c2 = last_q1 = None
            i += 2
        elif cmd in "Ll":
            nx, ny = float(tokens[i]), float(tokens[i + 1])
            if cmd == "l":
                nx += cur[0]
                ny += cur[1]
            poly.append((nx, ny))
            cur = (nx, ny)
            last_c2 = last_q1 = None
            i += 2
        elif cmd in "Hh":
            nx = float(tokens[i]) + (cur[0] if cmd == "h" else 0.0)
            poly.append((nx, cur[1]))
            cur = (nx, cur[1])
            last_c2 = last_q1 = None
            i += 1
        elif cmd in "Vv":
            ny = float(tokens[i]) + (cur[1] if cmd == "v" else 0.0)
            poly.append((cur[0], ny))
            cur = (cur[0], ny)
            last_c2 = last_q1 = None
            i += 1
        elif cmd in "Cc":
            vals = [float(tokens[i + k]) for k in range(6)]
            if cmd == "c":
                c1 = (cur[0] + vals[0], cur[1] + vals[1])
                c2 = (cur[0] + vals[2], cur[1] + vals[3])
                p1 = (cur[0] + vals[4], cur[1] + vals[5])
            else:
                c1, c2, p1 = (vals[0], vals[1]), (vals[2], vals[3]), (vals[4], vals[5])
            poly.extend(_eval_cubic(cur, c1, c2, p1))
            cur = p1
            last_c2, last_q1 = c2, None
            i += 6
        elif cmd in "Ss":
            vals = [float(tokens[i + k]) for k in range(4)]
            c1 = (2 * cur[0] - last_c2[0], 2 * cur[1] - last_c2[1]) if last_c2 else cur
            c2 = (cur[0] + vals[0], cur[1] + vals[1]) if cmd == "s" else (vals[0], vals[1])
            p1 = (cur[0] + vals[2], cur[1] + vals[3]) if cmd == "s" else (vals[2], vals[3])
            poly.extend(_eval_cubic(cur, c1, c2, p1))
            cur = p1
            last_c2, last_q1 = c2, None
            i += 4
        elif cmd in "Qq":
            vals = [float(tokens[i + k]) for k in range(4)]
            q1 = (cur[0] + vals[0], cur[1] + vals[1]) if cmd == "q" else (vals[0], vals[1])
            p1 = (cur[0] + vals[2], cur[1] + vals[3]) if cmd == "q" else (vals[2], vals[3])
            c1 = (cur[0] + (2 / 3) * (q1[0] - cur[0]), cur[1] + (2 / 3) * (q1[1] - cur[1]))
            c2 = (p1[0] + (2 / 3) * (q1[0] - p1[0]), p1[1] + (2 / 3) * (q1[1] - p1[1]))
            poly.extend(_eval_cubic(cur, c1, c2, p1))
            cur = p1
            last_q1, last_c2 = q1, None
            i += 4
        elif cmd in "Aa":
            rx, ry = float(tokens[i]), float(tokens[i + 1])
            rot = float(tokens[i + 2])
            large, sweep = int(float(tokens[i + 3])), int(float(tokens[i + 4]))
            nx, ny = float(tokens[i + 5]), float(tokens[i + 6])
            if cmd == "a":
                nx += cur[0]
                ny += cur[1]
            poly.extend(_eval_arc(cur, rx, ry, rot, large, sweep, (nx, ny)))
            cur = (nx, ny)
            last_c2 = last_q1 = None
            i += 7
        else:
            i += 1
    if poly:
        subpaths.append(poly)
    return subpaths


def compile_layer(layer):
    kind = layer["type"]
    if kind == "squircle":
        return squircle_path(layer["x"], layer["y"], layer["w"], layer["h"], layer["r"], layer.get("smoothness", 0.6))
    if kind == "superellipse":
        return superellipse_path(layer["cx"], layer["cy"], layer["rx"], layer["ry"], layer.get("n", 4.6), layer.get("segments", 16), layer.get("rot", 0.0))
    if kind == "chain":
        return circle_chain_path(layer["circles"], layer.get("closed", True), layer.get("modes"), layer.get("sides"))
    if kind == "lune":
        return lune_path(layer["c1"], layer["c2"], layer.get("op", "intersect"))
    if kind == "ring_sector":
        return ring_sector_path(layer["cx"], layer["cy"], layer["r_out"], layer["r_in"], layer["a0"], layer["a1"], layer.get("round_caps", False))
    if kind == "fillet_poly":
        return fillet_polygon_path(layer["pts"], layer["radii"], layer.get("closed", True), layer.get("kappa", 0.82))
    if kind == "cornu":
        return cornu_path(layer["pts"], layer.get("closed", False), layer.get("tweaks", 20))
    if kind == "circle":
        cx, cy, r = layer["cx"], layer["cy"], layer["r"]
        return f"M {fmt(cx + r)} {fmt(cy)} A {fmt(r)} {fmt(r)} 0 1 0 {fmt(cx - r)} {fmt(cy)} A {fmt(r)} {fmt(r)} 0 1 0 {fmt(cx + r)} {fmt(cy)} Z"
    if kind == "raw":
        return layer["d"]
    raise ValueError(f"Unknown primitive layer type: {kind}")


def build_svg_from_spec(spec):
    w, h = spec.get("width", 256), spec.get("height", 256)
    title = spec.get("title", "Geometric Mark")
    lines = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-labelledby="mark-title">',
        f'  <title id="mark-title">{title}</title>',
    ]
    for item in spec["paths"]:
        if "layers" in item:
            d_list = [compile_layer(ly) for ly in item["layers"]]
            d = " ".join(d_list)
        else:
            d = compile_layer(item)
        fill = item.get("fill", "currentColor")
        rule = f' fill-rule="{item["fill_rule"]}"' if item.get("fill_rule") else ""
        op = f' opacity="{item["opacity"]}"' if "opacity" in item else ""
        lines.append(f'  <path fill="{fill}"{rule}{op} d="{d}"/>')
    lines.append("</svg>")
    return "\n".join(lines)


def _hex_rgba(hex_str, opacity=1.0):
    h = hex_str.strip().lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    if len(h) != 6:
        return (20, 20, 20, round(255 * opacity))
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), round(255 * opacity))


def render_svg_png(svg_path, png_path, size=512, bg=None):
    """Pure-Python 4x supersampled Pillow rasterizer (no headless browser required)."""
    from PIL import Image, ImageDraw

    raw = open(svg_path, encoding="utf-8").read()
    root = ET.fromstring(raw)
    vb = [float(x) for x in root.get("viewBox", f"0 0 {size} {size}").split()]
    vx, vy, vw, vh = vb
    ss = size * 4
    scale = min(ss / vw, ss / vh)
    ox = (ss - vw * scale) * 0.5 - vx * scale
    oy = (ss - vh * scale) * 0.5 - vy * scale

    base = _hex_rgba(bg, 1.0) if bg else (255, 255, 255, 0)
    canvas = Image.new("RGBA", (ss, ss), base)

    for el in root.iter():
        tag = el.tag.split("}")[-1]
        if tag == "rect":
            rx0 = float(el.get("x", 0) or 0)
            ry0 = float(el.get("y", 0) or 0)
            rw0 = float(el.get("width", 0) or 0)
            rh0 = float(el.get("height", 0) or 0)
            rr = float(el.get("rx", el.get("ry", 0)) or 0)
            d = squircle_path(rx0, ry0, rw0, rh0, rr, smoothness=0.0) if rw0 > 0 and rh0 > 0 else ""
        elif tag == "circle":
            cx0, cy0, r0 = float(el.get("cx", 0) or 0), float(el.get("cy", 0) or 0), float(el.get("r", 0) or 0)
            d = f"M {fmt(cx0 + r0)} {fmt(cy0)} A {fmt(r0)} {fmt(r0)} 0 1 0 {fmt(cx0 - r0)} {fmt(cy0)} A {fmt(r0)} {fmt(r0)} 0 1 0 {fmt(cx0 + r0)} {fmt(cy0)} Z" if r0 > 0 else ""
        elif tag == "polygon":
            pts_raw = [float(v) for v in re.findall(r"[-+]?(?:\d*\.\d+|\d+)", el.get("points", ""))]
            d = ("M " + " L ".join(f"{fmt(pts_raw[k])} {fmt(pts_raw[k + 1])}" for k in range(0, len(pts_raw) - 1, 2)) + " Z") if len(pts_raw) >= 6 else ""
        elif tag == "path":
            d = el.get("d", "")
        else:
            continue
        fill = el.get("fill", "#111111")
        if fill in ("none", "transparent"):
            continue
        if fill == "currentColor":
            fill = "#111111"
        col = _hex_rgba(fill, float(el.get("opacity", "1")))
        rule = el.get("fill-rule", "nonzero")
        subs = flatten_svg_path(d)
        if not subs:
            continue
        if rule == "evenodd" and len(subs) > 1:
            mask = Image.new("L", (ss, ss), 0)
            for sub in subs:
                pts = [(ox + x * scale, oy + y * scale) for x, y in sub]
                if len(pts) < 3:
                    continue
                layer_m = Image.new("L", (ss, ss), 0)
                ImageDraw.Draw(layer_m).polygon(pts, fill=255)
                import numpy as np
                arr_m = np.array(mask)
                arr_l = np.array(layer_m)
                mask = Image.fromarray(arr_m ^ arr_l, mode="L")
            solid = Image.new("RGBA", (ss, ss), col)
            layer = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
            layer.paste(solid, (0, 0), mask)
            canvas = Image.alpha_composite(canvas, layer)
        else:
            layer = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
            drw = ImageDraw.Draw(layer)
            for sub in subs:
                pts = [(ox + x * scale, oy + y * scale) for x, y in sub]
                if len(pts) >= 3:
                    drw.polygon(pts, fill=col)
            canvas = Image.alpha_composite(canvas, layer)

    out = canvas.resize((size, size), Image.Resampling.LANCZOS)
    out.save(png_path)


def render_size_ladder(svg_path, out_png):
    """Create 128 -> 64 -> 32 -> 16 px positive + reversed inspection strip via Pillow."""
    from PIL import Image, ImageDraw
    sizes = [128, 64, 32, 16]
    pad = 20
    w = sum(sizes) + pad * (len(sizes) + 1)
    h = 160 * 2 + pad * 3
    sheet = Image.new("RGBA", (w, h), (246, 245, 242, 255))
    drw = ImageDraw.Draw(sheet)
    drw.rectangle([0, h // 2, w, h], fill=(17, 19, 24, 255))
    x = pad
    for sz in sizes:
        tmp = out_png + f".tmp_{sz}.png"
        render_svg_png(svg_path, tmp, size=sz)
        im = Image.open(tmp).convert("RGBA")
        sheet.alpha_composite(im, (x, pad + (128 - sz) // 2))
        sheet.alpha_composite(im, (x, h // 2 + pad + (128 - sz) // 2))
        os.remove(tmp)
        x += sz + pad
    sheet.save(out_png)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("spec", help="Input JSON spec file OR .svg file when used with --png")
    ap.add_argument("--svg", help="Write compiled SVG to path")
    ap.add_argument("--png", help="Render PNG preview at --size")
    ap.add_argument("--ladder", help="Render 128/64/32/16px positive+dark strip PNG")
    ap.add_argument("--size", type=int, default=512)
    ap.add_argument("--bg", help="Optional hex background for --png")
    a = ap.parse_args()

    svg_path = a.svg
    if a.spec.lower().endswith(".json"):
        spec = json.load(open(a.spec, encoding="utf-8"))
        markup = build_svg_from_spec(spec)
        if not svg_path:
            svg_path = os.path.splitext(a.spec)[0] + ".svg"
        with open(svg_path, "w", encoding="utf-8") as fh:
            fh.write(markup + "\n")
        print(f"wrote {svg_path}")
    else:
        svg_path = a.spec

    if a.png:
        render_svg_png(svg_path, a.png, size=a.size, bg=a.bg)
        print(f"wrote {a.png}")
    if a.ladder:
        render_size_ladder(svg_path, a.ladder)
        print(f"wrote {a.ladder}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
