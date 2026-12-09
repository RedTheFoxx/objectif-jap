"""Rebuild the browser data and accessible reference from the supplied programme."""
import json
import re
from html import escape
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = (root / "programme.md").read_text()
weeks = []
months = []
for line in source.splitlines():
    cells = [s.strip() for s in line.strip("|").split("|")]
    if re.fullmatch(r"S\d+", cells[0]) and len(cells) == 6:
        weeks.append(cells[2:])
    if len(cells) == 5 and cells[2].isdigit():
        months.append(cells)
assert len(weeks) == 58 and len(months) == 13
(root / "docs/data.js").write_text("export const weeks = " + json.dumps(weeks, ensure_ascii=False, indent=2)
    + ";\nexport const months = " + json.dumps(months, ensure_ascii=False, indent=2) + ";\n")

def inline(s):
    s = escape(s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    return re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)", r'<a href="\2">\1</a>', s)

lines = iter(source.splitlines())
body = []
for line in lines:
    if line.startswith("#"):
        n = len(line) - len(line.lstrip("#"))
        title = line[n:].strip()
        section = re.match(r"(\d+)\.", title)
        anchor = ' id="section-' + section[1] + '"' if n == 2 and section else ""
        body.append(f"<h{n}{anchor}>{inline(title)}</h{n}>")
    elif line.startswith("|"):
        table = [line]
        for row in lines:
            if not row.startswith("|"):
                break
            if re.match(r"^\|[-:| ]+\|$", row):
                continue
            table.append(row)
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
(root / "docs/reference.html").write_text('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Référentiel · Objectif Jap</title><link rel="stylesheet" href="style.css"><body class="reference"><main><a href="./#programme">‹ Programme</a>' + "\n".join(body) + '</main></body></html>')
