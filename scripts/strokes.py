"""Génère docs/kanji-strokes.js depuis hanzi-writer-data@2.0.1 (épinglé).

Source unique : https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/<caractère>.json
- filtre aux caractères de l'inventaire (docs/kanji-data.js),
- contour seul (médianes écartées), coordonnées entières boîte 1024,
- applique scripts/kanji-stroke-fixups.md (ordre des traits japonais, R1-bis),
- idempotent : le réseau n'est utilisé qu'au premier run (cache scripts/.cache/).
"""
import json
import re
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

root = Path(__file__).resolve().parents[1]
PKG = "hanzi-writer-data@2.0.1"
CDN = f"https://cdn.jsdelivr.net/npm/{PKG}"
cache = root / "scripts" / ".cache" / PKG
cache.mkdir(parents=True, exist_ok=True)
fixups_path = root / "scripts" / "kanji-stroke-fixups.md"

# --- Caractères de l'inventaire (source : docs/kanji-data.js généré) ---
kanji_data = (root / "docs" / "kanji-data.js").read_text()
chars = re.findall(r'"char": "(.)"', kanji_data)
assert chars and len(chars) == len(set(chars)), "inventaire vide ou doublons dans kanji-data.js"

# --- Correctifs d'ordre des traits (kanji-stroke-fixups.md) ---
# Ligne : - 直 : ordre chinois [1,2,...] → ordre japonais [1,3,2,...] — commentaire
fixup_re = re.compile(r"^- (\S)\s*:\s*ordre chinois \[([\d\s,]+)\]\s*→\s*ordre japonais \[([\d\s,]+)\]", re.M)
fixups = {}
in_code_block = False
for line in fixups_path.read_text().splitlines():
    if line.strip().startswith("```"):
        in_code_block = not in_code_block
        continue
    if in_code_block:
        continue  # exemple de format dans le document
    m = fixup_re.match(line.strip())
    if not m:
        continue
    char, cn, jp = m.group(1), m.group(2), m.group(3)
    cn_order = [int(x) for x in cn.split(",") if x.strip()]
    jp_order = [int(x) for x in jp.split(",") if x.strip()]
    assert char in chars, f"correctif pour un caractère hors inventaire : {char}"
    assert sorted(cn_order) == list(range(1, len(cn_order) + 1)), f"permution chinoise invalide : {char}"
    assert sorted(jp_order) == sorted(cn_order), f"le correctif japonais doit être une permutation : {char}"
    fixups[char] = jp_order  # jp_order[i] = index 1-based du trait source placé en position i
unparsed = []
in_code_block = False
for line in fixups_path.read_text().splitlines():
    if line.strip().startswith("```"):
        in_code_block = not in_code_block
        continue
    if not in_code_block and "ordre chinois" in line and not fixup_re.match(line.strip()):
        unparsed.append(line.strip())
assert not unparsed, f"ligne(s) de correctif non parsée(s) : {unparsed}"

# --- Téléchargement (thread池), cache disque ---
def fetch(char):
    dest = cache / f"{ord(char):05X}.json"
    if dest.exists():
        return char, dest
    url = f"{CDN}/{urllib.parse.quote(char)}.json"
    req = urllib.request.Request(url, headers={"User-Agent": "objectif-jap/prepare"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            data = r.read()
    except urllib.error.HTTPError:
        return char, None  # shinjitai japonais absent de la source chinoise → dégradation propre (edge case de la spec)
    json.loads(data)  # valide
    dest.write_bytes(data)
    return char, dest

print(f"{len(chars)} caractères ; correctifs : {len(fixups)}")
with ThreadPoolExecutor(max_workers=8) as pool:
    files = dict(pool.map(fetch, chars))

# --- Compaction : contours seuls, entiers, boîte 1024 ---
def compact_paths(raw_strokes):
    out = []
    for path in raw_strokes:
        # normalise les nombres : entiers, espaces simples
        tokens = re.findall(r"[MQZLHVCSTAmlhqzlvcsata]|-?[\d.]+", path)
        buf = []
        for t in tokens:
            if re.fullmatch(r"-?[\d.]+", t):
                n = round(float(t))
                buf.append(str(int(n)) if n == int(n) else t)
            else:
                buf.append(t.upper() if t.isalpha() else t)
        out.append(" ".join(buf))
    return out

strokes = {}
missing = []
for char, path in files.items():
    if path is None:
        missing.append(char)
        continue
    data = json.loads(Path(path).read_text())
    paths = compact_paths(data["strokes"])
    if char in fixups:
        jp = fixups[char]
        assert len(paths) == len(jp), f"{char} : permutation plus longue que les traits ({len(paths)} traits)"
        paths = [paths[i - 1] for i in jp]
    strokes[char] = paths

order = sorted(strokes)  # ordre de codepoint, stable
lines = ["export const strokes = {"]
for i, char in enumerate(order):
    lines.append(f'"{char}": [')
    paths = strokes[char]
    for j, p in enumerate(paths):
        lines.append(f'"{p}"' + ("," if j < len(paths) - 1 else ""))
    lines.append("]" + ("," if i < len(order) - 1 else ""))
lines.append("};")
(root / "docs" / "kanji-strokes.js").write_text("\n".join(lines) + "\n")
size = (root / "docs" / "kanji-strokes.js").stat().st_size
print(f"kanji-strokes.js : {len(strokes)} caractères, {size} octets ({size/1024:.0f} Ko)")
if missing:
    print(f"sans données de traits (dégradation propre côté app) : {''.join(missing)}")