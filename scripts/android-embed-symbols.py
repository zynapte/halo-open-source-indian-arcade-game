#!/usr/bin/env python3
"""Put the unstripped native libraries inside an .aab, where Google Play looks for native debug symbols.

Usage: android-embed-symbols.py <bundle.aab> <native-debug-symbols.zip>

Gradle only embeds symbols when its own strip step finds a tool for it, and with this Rust/Tauri build it does not, so
the bundle ships without any. This adds BUNDLE-METADATA/com.android.tools.build.debugsymbols/<abi>/<lib>.so.dbg for
every library in the symbols zip and removes the old signature; the caller signs the bundle again afterwards.
"""
import sys
import zipfile

PREFIX = "BUNDLE-METADATA/com.android.tools.build.debugsymbols/"


def is_signature(name: str) -> bool:
    upper = name.upper()
    return upper.startswith("META-INF/") and upper.endswith((".SF", ".RSA", ".DSA", ".EC", "/MANIFEST.MF"))


def embed(aab: str, symbols: str) -> int:
    added = 0
    with zipfile.ZipFile(symbols) as sym, zipfile.ZipFile(aab) as src:
        old = [i for i in src.infolist() if not is_signature(i.filename) and not i.filename.startswith(PREFIX)]
        out = aab + ".tmp"
        with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as dst:
            for info in old:
                dst.writestr(info, src.read(info.filename), compress_type=info.compress_type)
            for name in sym.namelist():
                if name.endswith(".so"):
                    dst.writestr(f"{PREFIX}{name}.dbg", sym.read(name))
                    added += 1
    import os

    os.replace(out, aab)
    return added


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    count = embed(sys.argv[1], sys.argv[2])
    if count == 0:
        sys.exit("No .so files found in the symbols zip.")
    print(f"embedded {count} native symbol files")
