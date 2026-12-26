
from io import BytesIO
from decimal import Decimal
from xml.sax.saxutils import escape

from django.db import transaction
from django.utils import timezone
from django.http import FileResponse
from django.shortcuts import get_object_or_404

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import ValidationError

from reportlab.lib import colors
from reportlab.lib.enums import TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

from .models import Invoice
from .serializers import InvoiceSerializer


class InvoiceListCreateView(generics.ListCreateAPIView):
    serializer_class = InvoiceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Invoice.objects.filter(user=self.request.user)

    @transaction.atomic
    def perform_create(self, serializer):
        invoice_number = serializer.validated_data.get("invoice_number")

        if not invoice_number:
            year = timezone.localdate().year
            prefix = f"INV-{year}-"

            existing_numbers = Invoice.objects.filter(
                user=self.request.user,
                invoice_number__startswith=prefix,
            ).values_list("invoice_number", flat=True)

            highest_number = 0

            for number in existing_numbers:
                try:
                    sequence = int(number.rsplit("-", 1)[-1])
                    highest_number = max(highest_number, sequence)
                except (ValueError, IndexError):
                    continue

            invoice_number = f"{prefix}{highest_number + 1:03d}"

        serializer.save(
            user=self.request.user,
            invoice_number=invoice_number,
        )


class InvoiceDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = InvoiceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Invoice.objects.filter(user=self.request.user)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def download_invoice_pdf(request, pk):
    invoice = get_object_or_404(
        Invoice,
        pk=pk,
        user=request.user,
    )

    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
    )

    styles = getSampleStyleSheet()

    styles.add(ParagraphStyle(
        name="InvoiceTitle",
        parent=styles["Title"],
        fontSize=24,
        textColor=colors.HexColor("#171916"),
        alignment=0,
        spaceAfter=8,
    ))

    styles.add(ParagraphStyle(
        name="SmallText",
        parent=styles["Normal"],
        fontSize=9,
        leading=14,
        textColor=colors.HexColor("#666666"),
    ))

    styles.add(ParagraphStyle(
        name="RightText",
        parent=styles["Normal"],
        alignment=TA_RIGHT,
        fontSize=10,
    ))

    story = []

    company = invoice.company_snapshot or {}
    client = invoice.client_snapshot or {}

    def safe_text(value):
        return escape(str(value or "—"))

    def money(value):
        return f"₹{Decimal(str(value or 0)):,.2f}"

    # Company and invoice heading
    company_name = company.get("name") or "Company"

    heading_data = [
        [
            Paragraph(
                f"<b>{safe_text(company_name)}</b>",
                styles["Heading2"],
            ),
            Paragraph(
                "<b>INVOICE</b>",
                styles["RightText"],
            ),
        ],
        [
            Paragraph(
                safe_text(company.get("address")),
                styles["SmallText"],
            ),
            Paragraph(
                f"Invoice: {safe_text(invoice.invoice_number)}",
                styles["RightText"],
            ),
        ],
        [
            Paragraph(
                safe_text(company.get("email")),
                styles["SmallText"],
            ),
            Paragraph(
                f"Date: {safe_text(invoice.invoice_date)}",
                styles["RightText"],
            ),
        ],
        [
            Paragraph(
                safe_text(company.get("phone")),
                styles["SmallText"],
            ),
            Paragraph(
                f"Due date: {safe_text(invoice.due_date)}",
                styles["RightText"],
            ),
        ],
    ]

    heading = Table(
        heading_data,
        colWidths=[90 * mm, 85 * mm],
    )

    heading.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))

    story.append(heading)
    story.append(Spacer(1, 15 * mm))

    # Client information
    story.append(Paragraph("BILL TO", styles["Heading3"]))
    story.append(Paragraph(
        f"<b>{safe_text(client.get('name'))}</b><br/>"
        f"{safe_text(client.get('company'))}<br/>"
        f"{safe_text(client.get('email'))}<br/>"
        f"{safe_text(client.get('address'))}",
        styles["Normal"],
    ))

    story.append(Spacer(1, 12 * mm))

    # Invoice items
    table_data = [[
        "Description",
        "Qty",
        "Rate",
        "Amount",
    ]]

    for item in invoice.items or []:
        description = (
            item.get("description")
            or item.get("name")
            or item.get("product")
            or "Item"
        )

        quantity = Decimal(str(item.get("quantity") or 0))
        rate = Decimal(str(
            item.get("rate")
            or item.get("unitPrice")
            or item.get("price")
            or 0
        ))

        amount = Decimal(str(
            item.get("amount")
            or item.get("total")
            or quantity * rate
        ))

        table_data.append([
            Paragraph(safe_text(description), styles["Normal"]),
            str(quantity),
            money(rate),
            money(amount),
        ])

    items_table = Table(
        table_data,
        colWidths=[85 * mm, 20 * mm, 30 * mm, 40 * mm],
        repeatRows=1,
    )

    items_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#171916")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#E9E7E0")),
        ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 9),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
    ]))

    story.append(items_table)
    story.append(Spacer(1, 10 * mm))

    # Totals
    totals_data = [
        ["Subtotal", money(invoice.subtotal)],
        ["Discount", money(invoice.discount_amount)],
        ["Tax", money(invoice.tax_amount)],
        ["Invoice Total", money(invoice.grand_total)],
        ["Amount Paid", money(invoice.amount_paid)],
        ["Balance Due", money(invoice.balance)],
    ]

    totals_table = Table(
        totals_data,
        colWidths=[45 * mm, 35 * mm],
        hAlign="RIGHT",
    )

    totals_table.setStyle(TableStyle([
        ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ("FONTNAME", (0, 3), (-1, 3), "Helvetica-Bold"),
        ("FONTNAME", (0, 5), (-1, 5), "Helvetica-Bold"),
        ("LINEABOVE", (0, 3), (-1, 3), 0.8, colors.HexColor("#B49A72")),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))

    story.append(totals_table)

    # Payment history
    story.append(Spacer(1, 12 * mm))
    story.append(Paragraph("PAYMENT HISTORY", styles["Heading3"]))

    payment_data = [[
        "Date",
        "Method",
        "Reference",
        "Amount",
    ]]

    for payment in invoice.payments or []:
        payment_data.append([
            safe_text(payment.get("paymentDate") or payment.get("payment_date")),
            safe_text(payment.get("paymentMethod") or payment.get("payment_method")),
            safe_text(payment.get("reference")),
            money(payment.get("amount")),
        ])

    if len(payment_data) == 1:
        payment_data.append(["No payments recorded", "", "", ""])

    payment_table = Table(
        payment_data,
        colWidths=[35 * mm, 40 * mm, 55 * mm, 30 * mm],
        repeatRows=1,
    )

    payment_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F3F0E9")),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#E9E7E0")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
    ]))

    story.append(payment_table)

    # Notes and terms
    if invoice.notes:
        story.append(Spacer(1, 10 * mm))
        story.append(Paragraph("NOTES", styles["Heading3"]))
        story.append(Paragraph(
            safe_text(invoice.notes),
            styles["Normal"],
        ))

    if invoice.terms:
        story.append(Spacer(1, 5 * mm))
        story.append(Paragraph("TERMS & CONDITIONS", styles["Heading3"]))
        story.append(Paragraph(
            safe_text(invoice.terms),
            styles["Normal"],
        ))

    document.build(story)

    buffer.seek(0)

    filename = f"{invoice.invoice_number}.pdf"

    return FileResponse(
        buffer,
        as_attachment=True,
        filename=filename,
        content_type="application/pdf",
    )
