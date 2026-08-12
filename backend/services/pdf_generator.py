import io
from pathlib import Path
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, Image as RLImage, KeepTogether
)
from typing import Dict, Any

# Absolute paths to pre-generated drone orthomosaic images
_SAMPLE_DIR  = Path(__file__).parent.parent / "samples"
BEFORE_IMAGE = _SAMPLE_DIR / "sample_drone_orthomosaic.jpg"
AFTER_IMAGE  = _SAMPLE_DIR / "sample_after_redevelopment.jpg"


def _ensure_images() -> None:
    """Lazily generate comparison images if not yet on disk."""
    if not BEFORE_IMAGE.exists() or not AFTER_IMAGE.exists():
        from services.sample_generator import (
            create_sample_drone_orthomosaic,
            create_sample_redevelopment_orthomosaic,
        )
        create_sample_drone_orthomosaic()
        create_sample_redevelopment_orthomosaic()


def generate_urban_plan_pdf(plan_data: Dict[str, Any], upload_id: str = None) -> bytes:
    """
    Generates an Executive Urban Redevelopment Master Plan PDF report (INR).
    Includes Before vs After drone orthomosaic comparison images.
    """
    _ensure_images()
    
    before_img_path = str(BEFORE_IMAGE)
    after_img_path = str(AFTER_IMAGE)
    
    if upload_id:
        from routers.spatial import ANALYSIS_STORE
        if upload_id in ANALYSIS_STORE:
            rec = ANALYSIS_STORE[upload_id]
            img_path = rec.get("file_path")
            if img_path and Path(img_path).exists():
                before_img_path = img_path
                base_img_path = img_path
                enh_path = Path(img_path).parent / f"enhanced_{Path(img_path).name}"
                if enh_path.exists():
                    base_img_path = str(enh_path)
                    
                out_path = str(Path(img_path).parent / f"after_{Path(img_path).name}")
                if not Path(out_path).exists():
                    from services.sample_generator import generate_dynamic_redevelopment_image
                    objects = rec.get("result", {}).get("objects", [])
                    try:
                        after_img_path = generate_dynamic_redevelopment_image(base_img_path, objects, out_path)
                    except Exception as e:
                        print(f"Failed generating dynamic after image for PDF: {e}")
                else:
                    after_img_path = out_path

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=36, leftMargin=36, topMargin=36, bottomMargin=36
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'DocTitle', parent=styles['Heading1'],
        fontName='Helvetica-Bold', fontSize=20, leading=24,
        textColor=colors.HexColor('#0891b2')
    )
    subtitle_style = ParagraphStyle(
        'DocSubTitle', parent=styles['Normal'],
        fontName='Helvetica', fontSize=9, leading=13,
        textColor=colors.HexColor('#64748b')
    )
    h2_style = ParagraphStyle(
        'H2Header', parent=styles['Heading2'],
        fontName='Helvetica-Bold', fontSize=13, leading=17,
        textColor=colors.HexColor('#0f172a'),
        spaceBefore=10, spaceAfter=5
    )
    label_style = ParagraphStyle(
        'Label', parent=styles['Normal'],
        fontName='Helvetica-Bold', fontSize=9,
        textColor=colors.HexColor('#475569'),
        alignment=1   # centre
    )
    body_style = ParagraphStyle(
        'BodyDark', parent=styles['Normal'],
        fontName='Helvetica', fontSize=9, leading=13,
        textColor=colors.HexColor('#334155')
    )
    caption_style = ParagraphStyle(
        'Caption', parent=styles['Normal'],
        fontName='Helvetica', fontSize=8, leading=11,
        textColor=colors.HexColor('#94a3b8'),
        alignment=1
    )

    elements = []

    # ── 1. Header ──────────────────────────────────────────────────────────
    elements.append(Paragraph("URBAN REDEVELOPMENT MASTER PLAN", title_style))
    elements.append(Paragraph(
        "AI-Optimized Infrastructure, Climate Adaptation & Resilient Layout",
        subtitle_style
    ))
    elements.append(Spacer(1, 8))
    elements.append(HRFlowable(
        width="100%", thickness=2,
        color=colors.HexColor('#06b6d4'),
        spaceBefore=1, spaceAfter=10
    ))

    # ── 2. KPI Summary Grid ────────────────────────────────────────────────
    summary = plan_data.get("summary", {})
    budget_inr = summary.get("estimated_budget_inr", 6500000)
    # Format INR with lakh/crore
    if budget_inr >= 10_000_000:
        budget_str = f"Rs. {budget_inr / 10_000_000:.2f} Cr"
    elif budget_inr >= 100_000:
        budget_str = f"Rs. {budget_inr / 100_000:.2f} L"
    else:
        budget_str = f"Rs. {budget_inr:,}"

    metrics_data = [
        [
            Paragraph(f"<b>Proposed Drainage:</b> {summary.get('drainage_km', 2.5)} km", body_style),
            Paragraph(f"<b>Emergency Roads:</b> {summary.get('emergency_roads_km', 1.8)} km", body_style),
            Paragraph(f"<b>Solar Panels:</b> {summary.get('solar_panels', 180)} units ({summary.get('solar_kw_total', 72)} kW)", body_style),
        ],
        [
            Paragraph(f"<b>Evacuation Shelters:</b> {summary.get('community_shelters', 2)} units", body_style),
            Paragraph(f"<b>Protected Houses:</b> {summary.get('protected_houses', 485)}", body_style),
            Paragraph(f"<b>Families Benefited:</b> {summary.get('families_benefited', 2150):,}", body_style),
        ],
        [
            Paragraph(f"<b>Estimated Budget:</b> {budget_str}", body_style),
            Paragraph(f"<b>Implementation:</b> {summary.get('implementation_time_months', 8)} Months", body_style),
            Paragraph("<b>Status:</b> Ready for Execution", body_style),
        ],
    ]

    kpi_table = Table(metrics_data, colWidths=[178, 178, 178])
    kpi_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f8fafc')),
        ('BOX',        (0, 0), (-1, -1), 1, colors.HexColor('#e2e8f0')),
        ('INNERGRID',  (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('PADDING',    (0, 0), (-1, -1), 7),
    ]))
    elements.append(kpi_table)
    elements.append(Spacer(1, 14))

    # ── 3. BEFORE vs AFTER IMAGE COMPARISON ───────────────────────────────
    elements.append(Paragraph("Site Comparison: Before vs After Redevelopment", h2_style))

    img_w = 252   # points  (≈ 3.5 inch each, fits two side-by-side in letter minus margins)
    img_h = 175   # points

    before_img = RLImage(before_img_path, width=img_w, height=img_h)
    after_img  = RLImage(after_img_path,  width=img_w, height=img_h)

    comparison_table = Table(
        [
            [before_img, Spacer(10, 1), after_img],
            [
                Paragraph("🔴  BEFORE — Current State", label_style),
                Spacer(10, 1),
                Paragraph("🟢  AFTER — Proposed Redevelopment", label_style),
            ],
            [
                Paragraph(
                    "Open drains, informal settlements, flood-prone zones, waste dumps & unplanned housing.",
                    caption_style
                ),
                Spacer(10, 1),
                Paragraph(
                    "Concrete drainage, solar rooftops, emergency access roads, green parks & safe shelters.",
                    caption_style
                ),
            ],
        ],
        colWidths=[img_w, 12, img_w],
    )
    comparison_table.setStyle(TableStyle([
        ('ALIGN',      (0, 0), (-1, -1), 'CENTER'),
        ('VALIGN',     (0, 0), (-1, -1), 'MIDDLE'),
        ('PADDING',    (0, 0), (-1, -1), 4),
        ('BOX',        (0, 0), (0, 0), 1, colors.HexColor('#fca5a5')),   # red border BEFORE
        ('BOX',        (2, 0), (2, 0), 1, colors.HexColor('#86efac')),   # green border AFTER
        ('BACKGROUND', (0, 1), (0, 1), colors.HexColor('#fef2f2')),
        ('BACKGROUND', (2, 1), (2, 1), colors.HexColor('#f0fdf4')),
        ('TEXTCOLOR',  (0, 1), (0, 1), colors.HexColor('#dc2626')),
        ('TEXTCOLOR',  (2, 1), (2, 1), colors.HexColor('#16a34a')),
    ]))
    elements.append(KeepTogether([comparison_table]))
    elements.append(Spacer(1, 14))

    # ── 4. Budget Allocation ───────────────────────────────────────────────
    elements.append(Paragraph("Budget & Capital Allocation (INR)", h2_style))

    budget_items = plan_data.get("budget_breakdown", [])
    b_rows = [["Infrastructure Domain", "Allocated Budget", "Share (%)"]]
    for item in budget_items:
        amt = item["amount_inr"]
        if amt >= 100_000:
            amt_str = f"Rs. {amt / 100_000:.2f} L"
        else:
            amt_str = f"Rs. {amt:,}"
        b_rows.append([item["category"], amt_str, f"{item['pct']}%"])

    b_table = Table(b_rows, colWidths=[260, 140, 134])
    b_table.setStyle(TableStyle([
        ('BACKGROUND',  (0, 0), (-1, 0), colors.HexColor('#0891b2')),
        ('TEXTCOLOR',   (0, 0), (-1, 0), colors.white),
        ('FONTNAME',    (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE',    (0, 0), (-1, 0), 9),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1),
         [colors.HexColor('#ffffff'), colors.HexColor('#f8fafc')]),
        ('BOX',         (0, 0), (-1, -1), 1, colors.HexColor('#cbd5e1')),
        ('INNERGRID',   (0, 0), (-1, -1), 0.5, colors.HexColor('#e2e8f0')),
        ('PADDING',     (0, 0), (-1, -1), 6),
    ]))
    elements.append(b_table)
    elements.append(Spacer(1, 14))

    # ── 5. Footer ─────────────────────────────────────────────────────────
    elements.append(HRFlowable(
        width="100%", thickness=1,
        color=colors.HexColor('#e2e8f0'),
        spaceBefore=8, spaceAfter=6
    ))
    elements.append(Paragraph(
        "Generated by Multi-Agent Spatial & Climate Intelligence System — Agent 4: Urban Layout Optimisation",
        subtitle_style
    ))

    doc.build(elements)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
