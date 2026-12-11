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
