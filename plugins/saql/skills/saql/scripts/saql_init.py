import argparse
import json
import os
import shutil
import sys
from pathlib import Path

TEMPLATE_ROOT = Path(__file__).resolve().parent.parent / "template"
CORE_FILES = (
    "build.py",
    "native.py",
    "audit.py",
    "verify.py",
    "engine/saql.hpp",
    "engine/render.cpp",
    "engine/viewer.js",
)
EXAMPLE_FILES = (
    "product.cpp",
    "views.json",
    "index.html",
)


def detect_compiler():
    env_cxx = os.getenv("CXX")
    if env_cxx:
        resolved = shutil.which(env_cxx) or (env_cxx if Path(env_cxx).is_file() else None)
        if resolved:
            return resolved
    for candidate in ("c++", "g++", "clang++", "cl", "zig"):
        found = shutil.which(candidate)
        if found:
            return found
    return None


def scaffold(target_dir, with_example, force):
    target = Path(target_dir).resolve()
    target.mkdir(parents=True, exist_ok=True)
    copied = []
    skipped = []
    for rel in CORE_FILES:
        src = TEMPLATE_ROOT / rel
        if not src.is_file():
            raise SystemExit(f"Missing template file: {src}")
        dst = target / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        if dst.exists() and not force:
            skipped.append(rel)
        else:
            shutil.copy2(src, dst)
            copied.append(rel)
    if with_example:
        for name in EXAMPLE_FILES:
            src = TEMPLATE_ROOT / "example" / name
            if not src.is_file():
                raise SystemExit(f"Missing example file: {src}")
            dst = target / name
            if dst.exists() and not force:
                skipped.append(name)
            else:
                shutil.copy2(src, dst)
                copied.append(name)
    return target, copied, skipped


def parse_args():
    parser = argparse.ArgumentParser(
        prog="saql_init.py",
        description="Scaffold a clean SAQL C++17 + WebGL 2 3D storefront workspace.",
    )
    parser.add_argument("target", nargs="?", help="Destination directory for the SAQL project.")
    parser.add_argument("--with-example", action="store_true", help="Copy starter product.cpp, views.json, and index.html.")
    parser.add_argument("--force", action="store_true", help="Overwrite existing files in the destination directory.")
    parser.add_argument("--check-only", action="store_true", help="Inspect Python, byte order, and C++17 compiler availability only.")
    parser.add_argument("--json", action="store_true", help="Emit machine-readable JSON output.")
    return parser.parse_args()


def main():
    args = parse_args()
    compiler = detect_compiler()
    little_endian = sys.byteorder == "little"
    if args.check_only:
        report = {
            "python": sys.version.split()[0],
            "little_endian": little_endian,
            "compiler": compiler,
            "ready": bool(compiler and little_endian),
        }
        print(json.dumps(report, indent=2) if args.json else json.dumps(report))
        return 0 if report["ready"] else 1
    if not args.target:
        raise SystemExit("Usage: python saql_init.py <target_dir> [--with-example] [--force] [--check-only] [--json]")
    target, copied, skipped = scaffold(args.target, args.with_example, args.force)
    report = {
        "target": str(target),
        "copied": copied,
        "skipped": skipped,
        "little_endian": little_endian,
        "compiler": compiler,
        "ready": bool(compiler and little_endian),
    }
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print(f"SAQL workspace initialized: {target}")
        print(f"  Copied : {len(copied)} file(s)")
        if skipped:
            print(f"  Skipped: {len(skipped)} existing file(s) (pass --force to overwrite)")
        if not little_endian:
            print("  ERROR  : Little-endian host required by SAQL build.py")
        elif compiler:
            print(f"  C++17  : {compiler}")
        else:
            print("  WARN   : No C++17 compiler found on PATH (g++, clang++, c++, cl, zig, or CXX).")
            print("           Install a C++17 compiler or set CXX before running `python build.py`.")
        print("  Next   : python build.py && python audit.py")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
