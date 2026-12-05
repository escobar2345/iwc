"""
md_to_pdf.py - Convert the project Markdown documents into styled PDF files.

Uses ReportLab (pure-Python, already in the venv) with registered Windows
TrueType fonts:
  * Body  : Segoe UI family (regular / bold / italic / bold-italic)
  * Code  : Consolas (has box-drawing glyphs used by the ASCII diagrams)
  * CJK   : Microsoft YaHei (fallback for the few CJK characters)

No pandoc / wkhtmltopdf / network access required.
"""

import os
import re
import sys
from datetime import date

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    XPreformatted, HRFlowable, PageBreak, KeepTogether,
)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FONTS = r"C:\Windows\Fonts"

PAGE_W, PAGE_H = A4
MARGIN_X = 15 * mm
MARGIN_T = 16 * mm
MARGIN_B = 16 * mm
DOC_W = PAGE_W - 2 * MARGIN_X

NAVY = colors.HexColor("#0b2e59")
SLATE = colors.HexColor("#1f2937")
GREY = colors.HexColor("#6b7280")
LIGHT = colors.HexColor("#f3f4f6")
LINE = colors.HexColor("#d0d7de")
CODEBG = colors.HexColor("#f6f8fa")
HEADBG = colors.HexColor("#0b2e59")
LINK = "#1155cc"


# --------------------------------------------------------------------------
# Fonts
# --------------------------------------------------------------------------
def register_fonts():
    def reg(name, fname, sub=None):
        path = os.path.join(FONTS, fname)
        if not os.path.exists(path):
            raise RuntimeError("Missing font: " + path)
        pdfmetrics.registerFont(TTFont(name, path, subfontIndex=sub if sub is not None else 0))

    reg("Body", "segoeui.ttf")
    reg("Body-Bold", "segoeuib.ttf")
    reg("Body-Italic", "segoeuii.ttf")
    reg("Body-BoldItalic", "segoeuiz.ttf")
    reg("Code", "consola.ttf")
    reg("Code-Bold", "consolab.ttf")
    reg("CJK", "msyh.ttc")

    pdfmetrics.registerFontFamily(
        "Body", normal="Body", bold="Body-Bold",
        italic="Body-Italic", boldItalic="Body-BoldItalic",
    )
    pdfmetrics.registerFontFamily(
        "Code", normal="Code", bold="Code-Bold",
        italic="Code", boldItalic="Code-Bold",
    )


# --------------------------------------------------------------------------
# Inline markup
# --------------------------------------------------------------------------
CODE_SPAN = re.compile(r"`([^`]+)`")
CJK_RE = re.compile(r"([\u2e80-\u9fff\uff00-\uffef]+)")


def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def wrap_cjk(s):
    return CJK_RE.sub(r'<font face="CJK">\1</font>', s)


def inline(text):
    """Convert a fragment of Markdown inline syntax to ReportLab mini-HTML."""
    spans = []

    def stash(m):
        spans.append(m.group(1))
        return "\x00%d\x00" % (len(spans) - 1)

    t = CODE_SPAN.sub(stash, text)
    t = esc(t)

    def link(m):
        txt, url = m.group(1), m.group(2)
        if url.startswith("#"):
            return txt  # internal anchor -> plain text
        return '<a href="%s" color="%s">%s</a>' % (url, LINK, txt)

    t = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", link, t)
    # bold/italic while code spans are still placeholders (so '*'
    # characters inside code spans cannot pair up across tags)
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
    t = re.sub(r"(?<!\*)\*(?!\*)([^*]+?)(?<!\*)\*(?!\*)", r"<i>\1</i>", t)

    def restore(m):
        return '<font face="Code">%s</font>' % esc(spans[int(m.group(1))])

    t = re.sub(r"\x00(\d+)\x00", restore, t)
    return wrap_cjk(t)


# --------------------------------------------------------------------------
# Markdown block parser
# --------------------------------------------------------------------------
HEAD_RE = re.compile(r"^(#{1,6})\s+(.*?)\s*$")
ULIST_RE = re.compile(r"^(\s*)[-*+]\s+(.*)$")
OLIST_RE = re.compile(r"^(\s*)(\d+)[.)]\s+(.*)$")
FENCE_RE = re.compile(r"^\s*```")
HR_RE = re.compile(r"^\s*([-*_])(?:\s*\1){2,}\s*$")
TSEP_RE = re.compile(r"^\s*\|?[\s:|-]+\|[\s:|-]*$")


def parse_blocks(text):
    lines = text.replace("\r\n", "\n").split("\n")
    blocks, i, n = [], 0, len(lines)

    def is_break(l):
        s = l.strip()
        return (s == "" or HEAD_RE.match(l) or FENCE_RE.match(l) or HR_RE.match(l)
                or ULIST_RE.match(l) or OLIST_RE.match(l)
                or s.startswith("|") or s.startswith(">"))

    while i < n:
        line = lines[i]
        if line.strip() == "":
            i += 1
            continue

        if FENCE_RE.match(line):
            i += 1
            buf = []
            while i < n and not FENCE_RE.match(lines[i]):
                buf.append(lines[i])
                i += 1
            i += 1
            blocks.append(("code", "\n".join(buf)))
            continue

        m = HEAD_RE.match(line)
        if m:
            blocks.append(("h", len(m.group(1)), m.group(2)))
            i += 1
            continue

        if HR_RE.match(line):
            blocks.append(("hr",))
            i += 1
            continue

        if line.strip().startswith(">"):
            buf = []
            while i < n and lines[i].strip().startswith(">"):
                buf.append(re.sub(r"^\s*>\s?", "", lines[i]))
                i += 1
            blocks.append(("quote", buf))
            continue

        if line.strip().startswith("|") and i + 1 < n and TSEP_RE.match(lines[i + 1]):
            header = split_row(lines[i])
            i += 2
            rows = []
            while i < n and lines[i].strip().startswith("|"):
                rows.append(split_row(lines[i]))
                i += 1
            blocks.append(("table", header, rows))
            continue

        mv = ULIST_RE.match(line)
        mn = OLIST_RE.match(line)
        if mv or mn:
            items = []
            cur = None
            while i < n:
                l = lines[i]
                if l.strip() == "":
                    break
                mu, mo = ULIST_RE.match(l), OLIST_RE.match(l)
                if mu:
                    items.append([len(mu.group(1)), "\u2022", mu.group(2)])
                    cur = items[-1]
                elif mo:
                    items.append([len(mo.group(1)), mo.group(2) + ".", mo.group(3)])
                    cur = items[-1]
                elif cur is not None and (l[:1] == " " or l[:1] == "\t"):
                    cur[2] += " " + l.strip()
                else:
                    break
                i += 1
            blocks.append(("list", items))
            continue

        buf = [line.strip()]
        i += 1
        while i < n and not is_break(lines[i]):
            buf.append(lines[i].strip())
            i += 1
        blocks.append(("p", " ".join(buf)))

    return blocks


def split_row(line):
    line = line.strip()
    if line.startswith("|"):
        line = line[1:]
    if line.endswith("|"):
        line = line[:-1]
    return [c.strip() for c in line.split("|")]


# --------------------------------------------------------------------------
# Styles
# --------------------------------------------------------------------------
def build_styles(code_size=8.2):
    s = {}
    s["body"] = ParagraphStyle("body", fontName="Body", fontSize=9.4, leading=13.6,
                               textColor=SLATE, spaceAfter=7)
    s["h1"] = ParagraphStyle("h1", fontName="Body-Bold", fontSize=21, leading=25,
                             textColor=NAVY, spaceBefore=4, spaceAfter=6)
    s["h2"] = ParagraphStyle("h2", fontName="Body-Bold", fontSize=15, leading=19,
                             textColor=NAVY, spaceBefore=14, spaceAfter=4)
    s["h3"] = ParagraphStyle("h3", fontName="Body-Bold", fontSize=12, leading=15.5,
                             textColor=SLATE, spaceBefore=11, spaceAfter=4)
    s["h4"] = ParagraphStyle("h4", fontName="Body-BoldItalic", fontSize=10.5, leading=13.5,
                             textColor=SLATE, spaceBefore=9, spaceAfter=3)
    s["quote"] = ParagraphStyle("quote", parent=s["body"], fontName="Body-Italic",
                                fontSize=9.2, leading=13.2,
                                textColor=colors.HexColor("#374151"),
                                backColor=LIGHT, borderColor=LINE, borderWidth=0.6,
                                borderPadding=7, leftIndent=6, rightIndent=6,
                                spaceBefore=4, spaceAfter=9)
    s["code"] = ParagraphStyle("code", fontName="Code", fontSize=code_size,
                               leading=code_size * 1.3,
                               textColor=colors.HexColor("#111827"))
    s["cell"] = ParagraphStyle("cell", fontName="Body", fontSize=8.1, leading=10.8,
                               textColor=SLATE)
    s["cellh"] = ParagraphStyle("cellh", fontName="Body-Bold", fontSize=8.1, leading=10.8,
                                textColor=colors.white)
    for lvl in range(4):
        s["li%d" % lvl] = ParagraphStyle(
            "li%d" % lvl, parent=s["body"], leftIndent=16 + lvl * 15,
            bulletIndent=lvl * 15 + 3, spaceAfter=3.5,
        )
    return s


TAG_RE = re.compile(r"<[^>]+>")


def make_table(header, rows, styles):
    ncol = len(header)

    def plain(c):
        return TAG_RE.sub("", c)

    data = [[Paragraph(inline(c), styles["cellh"]) for c in header]]
    for r in rows:
        cells = [Paragraph(inline(c), styles["cell"]) for c in r]
        while len(cells) < ncol:
            cells.append(Paragraph("", styles["cell"]))
        data.append(cells[:ncol])

    widths = []
    for c in range(ncol):
        lens = [len(plain(header[c]))]
        lens += [len(plain(r[c])) if c < len(r) else 0 for r in rows]
        widths.append(max(3, max(lens)))
    total = float(sum(widths))
    colw = [DOC_W * w / total for w in widths]

    t = Table(data, colWidths=colw, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), HEADBG),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.4, LINE),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
    ]))
    return t


# --------------------------------------------------------------------------
# Flowables
# --------------------------------------------------------------------------
def code_flowable(code_text, styles):
    lines = code_text.split("\n")
    maxlen = max((len(l) for l in lines), default=1) or 1
    size = min(8.2, (DOC_W - 30) / (maxlen * 0.545))
    size = max(5.0, size)
    st = styles["code"].clone(
        "code_dyn", fontSize=size, leading=size * 1.32,
        backColor=CODEBG, borderColor=LINE, borderWidth=0.5, borderPadding=6,
        leftIndent=0, rightIndent=0, spaceBefore=3, spaceAfter=10,
    )
    return XPreformatted(wrap_cjk(esc(code_text)), st)


def blocks_to_story(blocks, styles):
    story = []
    for b in blocks:
        kind = b[0]
        if kind == "h":
            lvl, txt = b[1], inline(b[2])
            story.append(Paragraph(txt, styles["h%d" % lvl]))
            if lvl == 1:
                story.append(HRFlowable(width="100%", thickness=1.1, color=NAVY,
                                        spaceBefore=2, spaceAfter=8))
            elif lvl == 2:
                story.append(HRFlowable(width="100%", thickness=0.5, color=LINE,
                                        spaceBefore=1, spaceAfter=6))
        elif kind == "p":
            story.append(Paragraph(inline(b[1]), styles["body"]))
        elif kind == "hr":
            story.append(HRFlowable(width="100%", thickness=0.5, color=LINE,
                                    spaceBefore=4, spaceAfter=8))
        elif kind == "quote":
            txt = "<br/>".join(inline(x) for x in b[1])
            story.append(Paragraph(txt, styles["quote"]))
        elif kind == "code":
            story.append(code_flowable(b[1], styles))
            story.append(Spacer(1, 7))
        elif kind == "list":
            for indent, marker, txt in b[1]:
                lvl = min(3, indent // 2)
                story.append(Paragraph(inline(txt), styles["li%d" % lvl], bulletText=marker))
        elif kind == "table":
            story.append(make_table(b[1], b[2], styles))
            story.append(Spacer(1, 9))
    return story


def cover_story(title, subtitle, styles):
    story = [Spacer(1, 150)]
    story.append(Paragraph(title, ParagraphStyle(
        "ct", fontName="Body-Bold", fontSize=30, leading=36, textColor=NAVY, spaceAfter=10)))
    story.append(HRFlowable(width="100%", thickness=2, color=NAVY,
                            spaceBefore=2, spaceAfter=14))
    story.append(Paragraph(subtitle, ParagraphStyle(
        "cs", fontName="Body-Italic", fontSize=13, leading=19, textColor=SLATE,
        spaceAfter=20)))
    story.append(Spacer(1, 18))
    story.append(Paragraph(
        "Generated %s from the repository source of truth." % date.today().isoformat(),
        ParagraphStyle("cd", fontName="Body", fontSize=9, textColor=GREY)))
    story.append(PageBreak())
    return story


# --------------------------------------------------------------------------
# Canvas / document
# --------------------------------------------------------------------------
from functools import partial  # noqa: E402


class FooterCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        self._title = kwargs.pop("title", "")
        super().__init__(*args, **kwargs)
        self._states = []

    def showPage(self):
        self._states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        total = len(self._states)
        for st in self._states:
            self.__dict__.update(st)
            self._footer(total)
            super().showPage()
        super().save()

    def _footer(self, total):
        if self._pageNumber == 1:
            return
        self.saveState()
        self.setStrokeColor(LINE)
        self.setLineWidth(0.5)
        self.line(MARGIN_X, 13 * mm, PAGE_W - MARGIN_X, 13 * mm)
        self.setFont("Body", 7.5)
        self.setFillColor(GREY)
        self.drawString(MARGIN_X, 8 * mm, "BOI Tech Academy  \u00b7  " + self._title)
        self.drawRightString(PAGE_W - MARGIN_X, 8 * mm,
                             "Page %d of %d" % (self._pageNumber, total))
        self.restoreState()


def build_doc(md_path, pdf_path, subtitle):
    text = open(md_path, encoding="utf-8").read()
    blocks = parse_blocks(text)

    title = os.path.splitext(os.path.basename(md_path))[0]
    if blocks and blocks[0][0] == "h" and blocks[0][1] == 1:
        title = blocks[0][2]
        blocks = blocks[1:]

    styles = build_styles()
    story = cover_story(title, subtitle, styles)
    story += blocks_to_story(blocks, styles)

    doc = SimpleDocTemplate(
        pdf_path, pagesize=A4,
        leftMargin=MARGIN_X, rightMargin=MARGIN_X,
        topMargin=MARGIN_T, bottomMargin=18 * mm,
        title=title, author="BOI Tech Academy", subject=subtitle,
        creator="tools/md_to_pdf.py",
    )
    doc.build(story, canvasmaker=partial(FooterCanvas, title=title))
    return title


STYLE = {
    "PROJECT_DOCUMENTATION.md": "Technical & Product Documentation",
    "INVESTOR_PITCH.md": "Sales & Investment Pitch",
}


def main(argv):
    register_fonts()
    targets = argv[1:] or list(STYLE.keys())
    for src in targets:
        src_path = src if os.path.isabs(src) else os.path.join(ROOT, src)
        if not os.path.exists(src_path):
            print("SKIP (missing):", src_path)
            continue
        base = os.path.basename(src_path)
        subtitle = STYLE.get(base, "Project Document")
        pdf_path = os.path.splitext(src_path)[0] + ".pdf"
        title = build_doc(src_path, pdf_path, subtitle)
        print("OK  %-28s -> %s  (%d bytes)"
              % (base, os.path.basename(pdf_path), os.path.getsize(pdf_path)))


if __name__ == "__main__":
    main(sys.argv)

