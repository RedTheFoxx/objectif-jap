"""Rebuild the browser data and accessible reference from the supplied programme."""
import json
import re
from html import escape
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = (root / "programme.md").read_text()
weeks = []
topics = []
months = []
for line in source.splitlines():
    cells = [s.strip() for s in line.strip("|").split("|")]
    if re.fullmatch(r"S\d+", cells[0]) and len(cells) == 7:
        assert cells[0] == f"S{len(weeks) + 1}"
        topics.append(cells[2])
        weeks.append(cells[3:])
    if len(cells) == 5 and cells[2].isdigit():
        months.append(cells)
assert len(weeks) == 58 and len(months) == 13
(root / "docs/data.js").write_text("export const weeks = " + json.dumps(weeks, ensure_ascii=False, indent=2)
    + ";\nexport const topics = " + json.dumps(topics, ensure_ascii=False, indent=2)
    + ";\nexport const months = " + json.dumps(months, ensure_ascii=False, indent=2) + ";\n")

# --- Table « Inventaire des kanji » de programme.md (contrats/programme-kanji.md) ---
KANJI_HEADER = ["Kanji", "Lectures", "Sens", "Mot", "Leçon Genki", "Semaine"]
LESSON_RE = re.compile(r"^L\d{1,2}$|^Compl\.$")
kanji = []
seen_chars = set()
in_section = header_seen = False
for line in source.splitlines():
    if line.startswith("## "):
        in_section = "Inventaire des kanji" in line
        header_seen = False
        continue
    if not in_section or not line.startswith("|"):
        continue
    cells = [s.strip() for s in line.strip("|").split("|")]
    assert len(cells) == 6, f"table kanji : ligne à {len(cells)} cellules, 6 attendu : {line}"
    if not header_seen:
        assert cells == KANJI_HEADER, f"en-tête de la table kanji inattendu : {cells}"
        header_seen = True
        continue
    if set(cells[0]) <= set("-: "):
        continue  # ligne de séparation
    char, reads, meaning, word, lesson, week = cells
    assert char and len(char) == 1 and "\u4e00" <= char <= "\u9fff", f"caractère non CJK unifié : {char!r}"
    assert char not in seen_chars, f"doublon de caractère : {char}"
    seen_chars.add(char)
    assert LESSON_RE.match(lesson), f"leçon invalide : {lesson!r}"
    assert re.fullmatch(r"\d+", week) and 1 <= int(week) <= 58, f"semaine invalide : {week!r}"
    kanji.append({
        "char": char,
        "reads": [r for r in re.split(r"[、/]", reads) if r.strip()],
        "meaning": meaning,
        "word": word,
        "lesson": lesson,
        "week": int(week),
    })
assert header_seen, "section « Inventaire des kanji » absente ou sans table"
assert len(kanji) >= 300, f"inventaire trop court : {len(kanji)} kanji (seuil 300)"
kanji.sort(key=lambda k: (k["week"], k["char"]))
(root / "docs/kanji-data.js").write_text("export const kanji = "
    + json.dumps(kanji, ensure_ascii=False, indent=1) + ";\n")
print(f"kanji-data.js : {len(kanji)} kanji")

def inline(s):
    s = escape(s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    return re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)", r'<a href="\2">\1</a>', s)

lines = iter(source.splitlines())
body = []
contents = []
for line in lines:
    if line.startswith("#"):
        n = len(line) - len(line.lstrip("#"))
        title = line[n:].strip()
        section = re.match(r"(\d+)\.", title)
        anchor = ' id="section-' + section[1] + '"' if n == 2 and section else ""
        if anchor:
            contents.append(f'<a href="#section-{section[1]}">{inline(title)}</a>')
        body.append(f"<h{n}{anchor}>{inline(title)}</h{n}>")
    elif line.startswith("|"):
        table = [line]
        for row in lines:
            if not row.startswith("|"):
                break
            if re.match(r"^\|[-:| ]+\|$", row):
                continue
            table.append(row)
        if line.startswith("| Sem. |"):
            headings = [v.strip() for v in line.strip("|").split("|")][3:]
            body.append('<div class="weeks">')
            for row in table[1:]:
                number, date, topic, *tasks = [inline(v.strip()) for v in row.strip("|").split("|")]
                body.append(f'<details><summary><span class="weeknumber">{number}</span>'
                            f'<span>{topic}<small>{date}</small></span></summary><dl>')
                for label, task in zip(headings, tasks):
                    body.append(f'<dt>{label}</dt><dd>{task}</dd>')
                body.append('</dl></details>')
            body.append('</div>')
            continue
        body.append('<div class="table-wrap"><table>')
        for i, row in enumerate(table):
            tag = "td" if i else "th"
            body.append("<tr>" + "".join(f"<{tag}>{inline(v.strip())}</{tag}>" for v in row.strip("|").split("|")) + "</tr>")
        body.append("</table></div>")
    elif line.startswith("```"):
        block = []
        for row in lines:
            if row.startswith("```"):
                break
            block.append(row)
        body.append("<pre>" + escape("\n".join(block)) + "</pre>")
    elif line.startswith("- "):
        body.append('<p class="list-line">• ' + inline(line[2:]) + "</p>")
    elif line.strip():
        body.append("<p>" + inline(line.lstrip("> ")) + "</p>")
reference_shell = """<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light"><meta name="theme-color" content="#141619">
<title>Référentiel · Objectif Jap</title><script src="theme.js"></script><link rel="stylesheet" href="style.css"></head>
<body class="reference"><main><header class="refbar"><a class="btn" href="./#programme">‹ Programme</a>
<button type="button" class="iconbtn theme-toggle" data-theme-toggle aria-label="Activer le thème clair"></button></header>"""
body.insert(1, '<details class="contents"><summary>Sommaire</summary><nav>' +
            "\n".join(contents) + '</nav></details>')
(root / "docs/reference.html").write_text(reference_shell + "\n".join(body) + '</main></body></html>')
