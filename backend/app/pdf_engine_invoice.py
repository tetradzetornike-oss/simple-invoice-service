import io
import base64
from datetime import datetime
from typing import Tuple

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from reportlab.lib import colors

from .schemas_invoice import InvoiceCreate, InvoiceItem


def _calculate_totals(invoice: InvoiceCreate) -> Tuple[float, float, float]:
    subtotal = sum(item.quantity * item.unit_price for item in invoice.items)
    tax_amount = subtotal * (invoice.tax_percent / 100.0)
    total = subtotal + tax_amount
    return round(subtotal, 2), round(tax_amount, 2), round(total, 2)


def _draw_optional_image(
    c: canvas.Canvas,
    data_base64: str,
    x: float,
    y: float,
    width_mm: float,
    height_mm: float,
) -> None:
    """Helper: დახატოს base64 სურათი, თუ შესაძლებელია."""
    try:
        if not data_base64:
            return

        raw = data_base64.split(",")[-1]
        img_bytes = base64.b64decode(raw)
        img_buffer = io.BytesIO(img_bytes)

        img = ImageReader(img_buffer)
        c.drawImage(
            img,
            x,
            y,
            width=width_mm * mm,
            height=height_mm * mm,
            preserveAspectRatio=True,
            mask="auto",
        )
    except Exception:
        # თუ არ გამოვიდა, უბრალოდ ვტოვებთ სურათის გარეშე
        pass


def build_invoice_pdf(invoice: InvoiceCreate) -> bytes:
    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)

    width, height = A4
    margin = 20 * mm

    # -------------------------------------------
    # TEMPLATE & CURRENCY SETTINGS
    # -------------------------------------------
    template = (invoice.template_style or "minimal").lower()

    if template == "blue":
        primary_color = colors.HexColor("#1D4ED8")  # Indigo/Blue
        header_line_color = colors.HexColor("#2563EB")
        table_header_bg = colors.HexColor("#EFF6FF")
    elif template == "classic":
        primary_color = colors.black
        header_line_color = colors.black
        table_header_bg = None
    else:  # minimal (default)
        primary_color = colors.black
        header_line_color = colors.HexColor("#CBD5E1")  # light gray
        table_header_bg = None

    currency = (invoice.currency or "USD").upper()
    symbol_map = {
        "USD": "$",
        "EUR": "€",
        "GBP": "£",
        "GEL": "₾",
    }
    currency_symbol = symbol_map.get(currency, "$")

    # -------------------------------------------
    # COMPANY INFO – ზემოთ მარცხნივ
    # -------------------------------------------
    c.setFillColor(primary_color)
    c.setFont("Helvetica-Bold", 16)
    c.drawString(margin, height - margin, invoice.company_name)

    c.setFillColor(colors.black)
    c.setFont("Helvetica", 9)
    y_company = height - margin - 14
    if invoice.company_address:
        for line in invoice.company_address.split("\n"):
            c.drawString(margin, y_company, line)
            y_company -= 11

    # -------------------------------------------
    # LOGO – ზემოთ მარჯვენა კუთხეში
    # -------------------------------------------
    logo_height_mm = 30.0
    logo_width_mm = 30.0
    logo_bottom_y = height - margin - logo_height_mm * mm
    logo_right_x = width - margin

    has_logo = bool(invoice.logo_base64)
    if has_logo and invoice.logo_base64:
        _draw_optional_image(
            c,
            invoice.logo_base64,
            x=logo_right_x - logo_width_mm * mm,
            y=logo_bottom_y + 20,
            width_mm=logo_width_mm,
            height_mm=logo_height_mm,
        )

    # -------------------------------------------
    # INVOICE title + meta – ლოგოს ქვეშ, მარჯვნივ
    # -------------------------------------------
    invoice_y = height - margin - 100  # <<< აქ მართავ ბლოკის სიმაღლეს

    c.setFillColor(primary_color)
    c.setFont("Helvetica-Bold", 18)
    c.drawRightString(width - margin, invoice_y, "INVOICE")

    c.setFillColor(colors.black)
    c.setFont("Helvetica", 10)

    c.drawRightString(
        width - margin,
        invoice_y - 18,
        f"No: {invoice.invoice_number}",
    )
    c.drawRightString(
        width - margin,
        invoice_y - 32,
        f"Date: {invoice.invoice_date.isoformat()}",
    )
    if invoice.due_date:
        c.drawRightString(
            width - margin,
            invoice_y - 46,
            f"Due: {invoice.due_date.isoformat()}",
        )

    # -------------------------------------------
    # CLIENT INFO – Bill To
    # -------------------------------------------
    start_y_after_header = min(y_company - 20, height - 150)

    c.setFont("Helvetica-Bold", 11)
    y_client = start_y_after_header
    c.drawString(margin, y_client, "Bill To:")
    y_client -= 14

    c.setFont("Helvetica", 10)
    c.drawString(margin, y_client, invoice.client_name)
    y_client -= 12

    if invoice.client_address:
        for line in invoice.client_address.split("\n"):
            c.drawString(margin, y_client, line)
            y_client -= 11

    # -------------------------------------------
    # TABLE HEADER – კლიენტის ბლოკის ქვემოთ
    # -------------------------------------------
    y_table = y_client - 50

    # სურვილის შემთხვევაში header background (blue template)
    if table_header_bg:
        c.setFillColor(table_header_bg)
        c.rect(
            margin,
            y_table - 4,
            width - 2 * margin,
            18,
            fill=1,
            stroke=0,
        )
        c.setFillColor(colors.black)

    c.setFont("Helvetica-Bold", 10)
    c.drawString(margin, y_table, "Item")
    c.drawRightString(width - 80 * mm, y_table, "Qty")
    c.drawRightString(width - 45 * mm, y_table, "Unit Price")
    c.drawRightString(width - margin, y_table, "Line Total")

    c.setStrokeColor(header_line_color)
    c.line(margin, y_table - 3, width - margin, y_table - 3)
    c.setStrokeColor(colors.black)

    # -------------------------------------------
    # TABLE ROWS
    # -------------------------------------------
    c.setFont("Helvetica", 10)
    y_table -= 18
    for item in invoice.items:
        line_total = item.quantity * item.unit_price
        if y_table < 80 * mm:
            # ახალი გვერდი
            c.showPage()
            width, height = A4
            y_table = height - margin - 40
            c.setFont("Helvetica-Bold", 10)
            c.drawString(margin, y_table, "Item")
            c.drawRightString(width - 80 * mm, y_table, "Qty")
            c.drawRightString(width - 45 * mm, y_table, "Unit Price")
            c.drawRightString(width - margin, y_table, "Line Total")
            c.line(margin, y_table - 3, width - margin, y_table - 3)
            c.setFont("Helvetica", 10)
            y_table -= 18

        c.drawString(margin, y_table, item.name)
        c.drawRightString(width - 80 * mm, y_table, f"{item.quantity:g}")
        c.drawRightString(
            width - 45 * mm,
            y_table,
            f"{currency_symbol}{item.unit_price:,.2f}",
        )
        c.drawRightString(
            width - margin,
            y_table,
            f"{currency_symbol}{line_total:,.2f}",
        )
        y_table -= 16

    # -------------------------------------------
    # TOTALS
    # -------------------------------------------
    subtotal, tax_amount, total = _calculate_totals(invoice)

    y_totals = y_table - 10
    c.setStrokeColor(header_line_color)
    c.line(width - 60 * mm, y_totals + 4, width - margin, y_totals + 4)
    c.setStrokeColor(colors.black)

    c.setFont("Helvetica", 10)
    c.drawRightString(width - 60 * mm, y_totals, "Subtotal:")
    c.drawRightString(
        width - margin,
        y_totals,
        f"{currency_symbol}{subtotal:,.2f}",
    )
    y_totals -= 14

    if invoice.tax_percent > 0:
        c.drawRightString(
            width - 60 * mm,
            y_totals,
            f"Tax ({invoice.tax_percent:.0f}%):",
        )
        c.drawRightString(
            width - margin,
            y_totals,
            f"{currency_symbol}{tax_amount:,.2f}",
        )
        y_totals -= 14

    c.setFont("Helvetica-Bold", 11)
    c.drawRightString(width - 60 * mm, y_totals, "Total:")
    c.drawRightString(
        width - margin,
        y_totals,
        f"{currency_symbol}{total:,.2f}",
    )

    # -------------------------------------------
    # PAYMENT DETAILS
    # -------------------------------------------
    current_y = y_totals

    if getattr(invoice, "payment_details", None):
        current_y -= 30
        c.setFont("Helvetica-Bold", 10)
        c.drawString(margin, current_y, "Payment details:")
        current_y -= 14

        c.setFont("Helvetica", 9)
        for line in invoice.payment_details.split("\n"):
            if current_y < 30 * mm:
                c.showPage()
                width, height = A4
                current_y = height - margin - 40
                c.setFont("Helvetica", 9)
            c.drawString(margin, current_y, line)
            current_y -= 11

    # -------------------------------------------
    # NOTE
    # -------------------------------------------
    if invoice.note:
        current_y -= 30
        c.setFont("Helvetica-Bold", 10)
        c.drawString(margin, current_y, "Note:")
        current_y -= 14

        c.setFont("Helvetica", 9)
        for line in invoice.note.split("\n"):
            if current_y < 30 * mm:
                c.showPage()
                width, height = A4
                current_y = height - margin - 40
                c.setFont("Helvetica", 9)
            c.drawString(margin, current_y, line)
            current_y -= 11

    # -------------------------------------------
    # OPTIONAL STAMP – ქვედა მარცხენა მხარეს
    # -------------------------------------------
    if invoice.stamp_base64:
        _draw_optional_image(
            c,
            invoice.stamp_base64,
            x=margin,
            y=20 * mm,
            width_mm=35,
            height_mm=35,
        )

    # -------------------------------------------
    # FOOTER – Generated timestamp
    # -------------------------------------------
    c.setFont("Helvetica-Oblique", 8)
    footer_text = f"Generated on {datetime.utcnow().isoformat()} (UTC)"
    c.drawRightString(width - margin, 15 * mm, footer_text)

    c.showPage()
    c.save()
    buffer.seek(0)
    return buffer.getvalue()
