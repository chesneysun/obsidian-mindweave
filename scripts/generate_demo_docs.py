"""Generate MindWeave's original demo documents (DOCX + PDF).

The demo prose is original to this project and may be reused under the repo's
MIT license. This helper is optional for contributors; the generated files are
committed under examples/source-docs. Requires python-docx and reportlab.
"""
from __future__ import annotations

from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
_EXTRA_DEPS = ROOT / ".tmp-pydeps"
if _EXTRA_DEPS.exists() and str(_EXTRA_DEPS) not in sys.path:
    sys.path.insert(0, str(_EXTRA_DEPS))

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Pt, RGBColor
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import ListFlowable, ListItem, PageBreak, Paragraph, SimpleDocTemplate, Spacer


OUT = ROOT / "examples" / "source-docs"
OUT.mkdir(parents=True, exist_ok=True)

TITLE = "学习科学：把努力用在记忆的关键处"

SECTIONS = [
    {
        "heading": "一、为什么学完就忘",
        "paragraphs": [
            "记忆不是一次写入的录音，而会在提取和间隔中重新巩固。新知识刚学完时看起来熟悉，往往只是“识别感”，不等于考试时能主动想起。",
            "遗忘曲线说明：没有复习时，记忆保持量先快后慢地下降；间隔后的提取能延缓下降。",
        ],
        "bullets": [],
        "subsections": [],
    },
    {
        "heading": "二、提取练习：先想，再看",
        "paragraphs": [
            "定义：提取练习是在不看材料的情况下，主动从记忆中找回答案，再把答案与原文核对。",
        ],
        "bullets": [
            "步骤一：合上材料，写下你能想到的要点。",
            "步骤二：卡住时先标记，不要立刻翻答案。",
            "步骤三：查看原文后，用另一种颜色补充遗漏。",
            "误区：把重读一遍当成练习；重读会提高熟悉感，却不一定提高独立回忆。",
            "误区：一卡住就看答案；这样练到的是识别，不是提取。",
            "误区：只抄写原文，不用自己的话重组。",
        ],
        "subsections": [],
    },
    {
        "heading": "三、间隔复习：把复习摊开",
        "paragraphs": [
            "间隔效应：同样的复习次数，分散到不同时间，通常比一次集中学习保留得更久。",
            "一个起步安排：学习当天、第二天、第四天、第七天、第十四天各做一次短提取。",
            "调整原则：答得越吃力，下一次间隔可以更短；连续两次轻松答对，可把间隔拉长。不要等到完全忘记才复习；适度困难更有利于长期保持。",
        ],
        "bullets": [],
        "subsections": [],
    },
    {
        "heading": "四、交错练习：不要整块刷同一种题",
        "paragraphs": [
            "交错练习：在同一段练习中混合不同类型或不同主题的题目，而不是长时间只练一种。",
            "作用：迫使大脑每次重新判断“这是哪类问题、该用什么方法”。",
        ],
        "bullets": [
            "适用边界：刚开始接触新方法时，先做少量集中示范；基本会做后，再逐步加入交错。",
            "注意：交错会让练习当下感觉更吃力，短期正确率也可能下降，但迁移表现往往更好。",
        ],
        "subsections": [],
    },
    {
        "heading": "五、反思与校准",
        "paragraphs": [
            "盲目自信：能看懂答案，就以为自己已经掌握。",
            "校准方法：先预测自测得分，再核对实际结果，记录差距。",
        ],
        "bullets": [
            "每次复习结束用三分钟回答：我记住了什么？哪里还模糊？下一次先测什么？",
            "避免把荧光笔和划线当作主要学习成果；它们只是标记，不是提取。",
        ],
        "subsections": [],
    },
    {
        "heading": "六、一周实践清单",
        "paragraphs": [],
        "bullets": [],
        "subsections": [],
        "table": [
            ["时间", "行动"],
            ["学习后立即", "合上材料写 5 个要点"],
            ["第 2 天", "不看答案做 3 道自测题"],
            ["第 4 天", "重画本章结构图，再对照补漏"],
            ["第 7 天", "交错做两种题型"],
            ["周末", "记录错误原因，安排下周复习"],
        ],
    },
    {
        "heading": "七、术语速查",
        "paragraphs": [],
        "bullets": [],
        "subsections": [],
        "table": [
            ["术语", "简短解释"],
            ["提取练习", "先主动回忆，再核对原文"],
            ["间隔效应", "把复习分散到不同时间更持久"],
            ["交错练习", "混合类型练习，练辨别与迁移"],
            ["盲目自信", "熟悉感被误当成掌握"],
        ],
    },
]

CLOSING = "记住：让学习变难一点的方法，不是故意找麻烦，而是让记忆在需要时更容易被找到。"


def make_docx() -> Path:
    doc = Document()
    normal = doc.styles["Normal"]
    normal.font.name = "Microsoft YaHei"
    normal.font.size = Pt(11)

    title = doc.add_heading(TITLE, level=1)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    meta = doc.add_paragraph("MindWeave 原创演示资料 · 可用于自由学习与再分发")
    meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    meta.runs[0].italic = True
    meta.runs[0].font.size = Pt(9)
    meta.runs[0].font.color.rgb = RGBColor(110, 110, 110)

    for section in SECTIONS:
        doc.add_heading(section["heading"], level=2)
        for p in section["paragraphs"]:
            doc.add_paragraph(p)
        for b in section["bullets"]:
            doc.add_paragraph(b, style="List Bullet")
        table_data = section.get("table")
        if table_data:
            table = doc.add_table(rows=len(table_data), cols=len(table_data[0]))
            table.style = "Light Shading Accent 1"
            for r, row in enumerate(table_data):
                for c, text in enumerate(row):
                    table.cell(r, c).text = text
    doc.add_paragraph(CLOSING)
    out = OUT / f"{TITLE}.docx"
    doc.save(out)
    return out


def make_pdf() -> Path:
    font_regular = r"C:\Windows\Fonts\Deng.ttf"
    font_bold = r"C:\Windows\Fonts\Dengb.ttf"
    pdfmetrics.registerFont(TTFont("MindWeaveCN", font_regular))
    pdfmetrics.registerFont(TTFont("MindWeaveCN-Bold", font_bold))

    out = OUT / f"{TITLE}.pdf"
    doc = SimpleDocTemplate(
        str(out),
        pagesize=A4,
        rightMargin=20 * mm,
        leftMargin=20 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title=TITLE,
        author="MindWeave",
    )
    base = getSampleStyleSheet()
    h1 = ParagraphStyle("MWTitle", parent=base["Title"], fontName="MindWeaveCN-Bold", fontSize=20, leading=28, spaceAfter=4 * mm)
    meta_style = ParagraphStyle("MWMeta", parent=base["Normal"], fontName="MindWeaveCN", fontSize=8.5, textColor=colors.HexColor("#666666"), alignment=1, spaceAfter=4 * mm)
    h2 = ParagraphStyle("MWH2", parent=base["Heading2"], fontName="MindWeaveCN-Bold", fontSize=13.5, leading=20, spaceBefore=4 * mm, spaceAfter=2 * mm, textColor=colors.HexColor("#1e3a5f"))
    body = ParagraphStyle("MWBody", parent=base["BodyText"], fontName="MindWeaveCN", fontSize=10.5, leading=18, spaceAfter=1.5 * mm)
    bullet_style = ParagraphStyle("MWBullet", parent=body, leftIndent=10, bulletIndent=3)
    footer = ParagraphStyle("MWFooter", parent=body, fontSize=8, textColor=colors.HexColor("#777777"), alignment=1)

    story = [Paragraph(TITLE, h1), Paragraph("MindWeave 原创演示资料 · 可用于自由学习与再分发", meta_style)]
    for section in SECTIONS:
        story.append(Paragraph(section["heading"], h2))
        for p in section["paragraphs"]:
            story.append(Paragraph(p, body))
        if section["bullets"]:
            from xml.sax.saxutils import escape

            for bullet_text in section["bullets"]:
                story.append(Paragraph("• " + escape(bullet_text), bullet_style))
        table_data = section.get("table")
        if table_data:
            from reportlab.platypus import Table, TableStyle

            t = Table(table_data, colWidths=[36 * mm, 128 * mm], hAlign="LEFT")
            t.setStyle(
                TableStyle(
                    [
                        ("FONTNAME", (0, 0), (-1, -1), "MindWeaveCN"),
                        ("FONTNAME", (0, 0), (-1, 0), "MindWeaveCN-Bold"),
                        ("FONTSIZE", (0, 0), (-1, -1), 9.5),
                        ("LEADING", (0, 0), (-1, -1), 15),
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#dbeafe")),
                        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#94a3b8")),
                        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                        ("TOPPADDING", (0, 0), (-1, -1), 4),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                    ]
                )
            )
            story.append(Spacer(1, 2 * mm))
            story.append(t)
    story.append(Spacer(1, 3 * mm))
    story.append(Paragraph(CLOSING, body))

    def on_page(canvas, document):
        canvas.saveState()
        canvas.setFont("MindWeaveCN", 8)
        canvas.setFillColor(colors.HexColor("#777777"))
        canvas.drawCentredString(A4[0] / 2, 10 * mm, f"MindWeave 原创示例  ·  第 {document.page} 页")
        canvas.restoreState()

    doc.build(story, onFirstPage=on_page, onLaterPages=on_page)
    return out


if __name__ == "__main__":
    print(make_docx())
    print(make_pdf())
