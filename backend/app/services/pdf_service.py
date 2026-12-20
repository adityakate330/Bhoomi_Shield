"""ReportLab PDF Claim Dossier generator with embedded QR code & NDVI chart."""

import io
from datetime import datetime, timezone
from typing import Any, Dict, List

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    Image,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.services.qr_service import build_verify_url, generate_qr_png_bytes
from app.services.scoring import DECISION_SUPPORT_DISCLAIMER

FOREST = colors.HexColor("#14532d")
NAVY = colors.HexColor("#0b1b2b")
WHEAT = colors.HexColor("#f5e9c8")
AMBER_BG = colors.HexColor("#fef3c7")
LIGHT_GRAY = colors.HexColor("#f3f4f6")


def _footer_canvas(canvas, doc):
    canvas.saveState()
    canvas.setFont("Helvetica", 7)
    canvas.setFillColor(colors.HexColor("#4b5563"))
    canvas.drawString(
        1.5 * cm,
        1.0 * cm,
        "BHOOMI-SHIELD (Decision-Support Only): Does not establish legal ownership, eligibility, or approve claims.",
    )
    canvas.drawRightString(A4[0] - 1.5 * cm, 1.0 * cm, f"Page {doc.page}")
    canvas.restoreState()


def _render_ndvi_chart_png(ndvi_series: List[Dict[str, Any]], disaster_date: str) -> bytes:
    months = [pt.get("month", "") for pt in ndvi_series]
    ndvi_vals = [pt.get("ndvi") if pt.get("ndvi") is not None else float("nan") for pt in ndvi_series]
    baseline_vals = [pt.get("baseline", 0.4) for pt in ndvi_series]

    fig, ax = plt.subplots(figsize=(6.8, 2.7), dpi=140)
    ax.plot(months, baseline_vals, linestyle="--", color="#9c6633", linewidth=1.6, label="Historical Baseline")
    ax.plot(months, ndvi_vals, marker="o", color="#14532d", linewidth=2.2, markersize=4.5, label="Parcel NDVI (Sentinel-2)")

    try:
        m_idx = max(0, min(len(months) - 1, int(disaster_date[5:7]) - 1))
        ax.axvline(x=m_idx, color="#dc2626", linestyle=":", linewidth=1.8, label=f"Disaster ({disaster_date})")
    except Exception:
        pass

    ax.set_ylim(0, 1.0)
    ax.set_ylabel("NDVI")
    ax.set_title("Multi-Temporal Vegetation Trajectory (Synthetic Sentinel-2 L2A)", fontsize=10, fontweight="bold")
    ax.grid(True, linestyle="--", alpha=0.3)
    ax.legend(fontsize=7.5, loc="lower left")
    fig.tight_layout()

    buf = io.BytesIO()
    fig.savefig(buf, format="PNG")
    plt.close(fig)
    return buf.getvalue()


def generate_claim_packet_pdf(claim_dict: Dict[str, Any], evidence: Dict[str, Any]) -> bytes:
    """Build a structured, QR-verifiable PDF claim dossier and return raw bytes."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=1.5 * cm,
        rightMargin=1.5 * cm,
        topMargin=1.5 * cm,
        bottomMargin=1.8 * cm,
        title=f"BHOOMI-SHIELD Claim Packet {claim_dict['id']}",
    )

    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=18, textColor=FOREST, spaceAfter=6)
    h2 = ParagraphStyle("H2", parent=styles["Heading2"], fontSize=12, textColor=NAVY, spaceBefore=12, spaceAfter=6)
    body = ParagraphStyle("Body", parent=styles["Normal"], fontSize=9, leading=13)
    small = ParagraphStyle("Small", parent=styles["Normal"], fontSize=8, textColor=colors.HexColor("#374151"), leading=11)

    story = []

    # Cover header + QR
    qr_bytes = generate_qr_png_bytes(claim_dict["id"], claim_dict.get("head_hash", ""))
    qr_img = Image(io.BytesIO(qr_bytes), width=3.2 * cm, height=3.2 * cm)
    verify_url = build_verify_url(claim_dict["id"], claim_dict.get("head_hash", ""))

    header_tbl = Table(
        [
            [
                Paragraph(
                    f"<b>BHOOMI-SHIELD</b><br/><font size='10' color='#7f4f24'>Disaster Compensation Claim Evidence Dossier</font>"
                    f"<br/><br/><b>Claim ID:</b> {claim_dict['id']}"
                    f"<br/><b>Generated (UTC):</b> {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}"
                    f"<br/><b>Head SHA-256:</b> <font size='7'>{claim_dict.get('head_hash', '')}</font>"
                    f"<br/><b>Verify URL:</b> <font size='7' color='#14532d'>{verify_url}</font>",
                    body,
                ),
                qr_img,
            ]
        ],
        colWidths=[14.2 * cm, 3.6 * cm],
    )
    header_tbl.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("BOX", (0, 0), (-1, -1), 1.2, FOREST),
                ("BACKGROUND", (0, 0), (-1, -1), WHEAT),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 10),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
            ]
        )
    )
    story.append(header_tbl)
    story.append(Spacer(1, 0.35 * cm))

    # Disclaimer strip
    disc_tbl = Table([[Paragraph(f"<b>IMPORTANT DISCLAIMER:</b> {DECISION_SUPPORT_DISCLAIMER}", small)]], colWidths=[17.8 * cm])
    disc_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), AMBER_BG),
                ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#d97706")),
                ("PADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    story.append(disc_tbl)

    # Farmer & Parcel Summary
    story.append(Paragraph("1. Farmer, Parcel & Disaster Summary", h2))
    farmer = claim_dict["farmer"]
    parcel = claim_dict["parcel"]
    summary_rows = [
        ["Farmer Name", farmer["name"], "Tenure Type", farmer["tenure_type"]],
        ["Location", f"{farmer['village']}, {farmer['district']}, {farmer['state']}", "Survey No.", parcel["survey_number"]],
        ["Disaster Event", f"{claim_dict['disaster_type'].upper()} on {claim_dict['disaster_date']}", "Season", claim_dict["season"]],
        ["Parcel Area", f"{parcel['area_ha']} ha", "Est. Potential Affected", f"{parcel['estimated_affected_ha']} ha ({claim_dict['disaster_overlap_pct']}%)"],
        ["Declared Crops", ", ".join(claim_dict["declared_crops"]), "Evidence Score", f"{evidence['total_score']} / 100 ({evidence['confidence_label']})"],
    ]
    st = Table(summary_rows, colWidths=[3.3 * cm, 5.6 * cm, 3.8 * cm, 5.1 * cm])
    st.setStyle(
        TableStyle(
            [
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.2),
                ("BACKGROUND", (0, 0), (0, -1), LIGHT_GRAY),
                ("BACKGROUND", (2, 0), (2, -1), LIGHT_GRAY),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#d1d5db")),
                ("PADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(st)

    # NDVI Chart
    story.append(Paragraph("2. Satellite Evidence — NDVI Crop History", h2))
    if claim_dict.get("ndvi_series"):
        chart_png = _render_ndvi_chart_png(claim_dict["ndvi_series"], claim_dict["disaster_date"])
        story.append(Image(io.BytesIO(chart_png), width=17.4 * cm, height=6.9 * cm))
    story.append(Spacer(1, 0.2 * cm))

    # Evidence Completeness Breakdown
    story.append(Paragraph("3. Evidence Completeness Breakdown (Total = 100)", h2))
    score_rows = [["Category", "Source", "Score", "Reasoning"]]
    for s in evidence["sub_scores"]:
        score_rows.append([s["label"], s["source"], f"{s['score']}/{s['max_score']}", s["reasoning"]])
    sc_tbl = Table(score_rows, colWidths=[4.2 * cm, 3.4 * cm, 1.8 * cm, 8.4 * cm])
    sc_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), FOREST),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 7.6),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#d1d5db")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("PADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    story.append(sc_tbl)

    story.append(PageBreak())

    # Attestations
    story.append(Paragraph("4. Community & Village Official Attestations", h2))
    atts = claim_dict.get("attestations") or []
    if not atts:
        story.append(Paragraph("No attestations recorded at packet generation time.", body))
    else:
        att_rows = [["Witness / Official", "Role", "Crop Observed", "Confidence", "Receipt Hash (short)"]]
        for a in atts:
            att_rows.append([a["name"], a["role"], a["crop_observed"], a["confidence"], a["record_hash"][:16] + "…"])
        at_tbl = Table(att_rows, colWidths=[4.8 * cm, 2.2 * cm, 3.8 * cm, 2.3 * cm, 4.7 * cm])
        at_tbl.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), NAVY),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 7.8),
                    ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#d1d5db")),
                    ("PADDING", (0, 0), (-1, -1), 4),
                ]
            )
        )
        story.append(at_tbl)

    # Missing, inconsistencies & uncertainty disclosures
    story.append(Paragraph("5. Missing Information, Inconsistencies & Uncertainties", h2))
    for label, key in [
        ("Missing Evidence", "missing_evidence"),
        ("Flagged Inconsistencies", "inconsistencies"),
        ("Uncertainty Disclosures", "uncertainties"),
    ]:
        items = evidence.get(key) or []
        story.append(Paragraph(f"<b>{label} ({len(items)})</b>", body))
        if not items:
            story.append(Paragraph("• None flagged.", small))
        for item in items:
            story.append(Paragraph(f"• <b>{item['title']}:</b> {item['detail']}", small))
        story.append(Spacer(1, 0.15 * cm))

    # Source references
    story.append(Paragraph("6. Geospatial Source References", h2))
    for src in claim_dict.get("satellite_sources") or []:
        story.append(
            Paragraph(
                f"• <b>{src['provider']}</b> — {src['metric']} (Acq: {src['acquisition_date']}, synthetic={src.get('synthetic', True)})",
                small,
            )
        )

    # Audit hash chain
    story.append(Paragraph("7. Tamper-Evident Audit Hash Chain", h2))
    aud_rows = [["#", "Event", "Actor", "Timestamp (UTC)", "Record Hash (prefix)"]]
    for idx, entry in enumerate(claim_dict.get("audit_chain") or [], start=1):
        aud_rows.append(
            [
                str(idx),
                entry["event_type"],
                entry["actor_role"],
                entry["timestamp"][:19],
                entry["record_hash"][:18] + "…",
            ]
        )
    au_tbl = Table(aud_rows, colWidths=[0.9 * cm, 3.6 * cm, 2.5 * cm, 4.0 * cm, 6.8 * cm])
    au_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), FOREST),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 7.4),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#d1d5db")),
                ("PADDING", (0, 0), (-1, -1), 3.5),
            ]
        )
    )
    story.append(au_tbl)

    doc.build(story, onFirstPage=_footer_canvas, onLaterPages=_footer_canvas)
    return buf.getvalue()
