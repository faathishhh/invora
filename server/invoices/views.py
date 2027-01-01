
from io import BytesIO
from decimal import Decimal
from zipfile import ZipFile, ZIP_DEFLATED
from xml.sax.saxutils import escape
import re

from django.db import transaction
from django.utils import timezone
from django.utils.dateparse import parse_date
from django.http import FileResponse, HttpResponse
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

    def get_serializer_class(self):
        if self.request.method == "GET":
            from .serializers import InvoiceListSerializer
            return InvoiceListSerializer

        return InvoiceSerializer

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


def safe_filename(value):
    """Make a safe filename for PDFs and ZIP folders."""
    value = str(value or "Invoice")
    value = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "_", value)
    return value.strip(" .") or "Invoice"


def build_invoice_pdf(invoice):
    """
    Generate a PDF using the same ReportLab invoice layout
    used by the existing single-invoice download.
    """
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
        return escape(str(value or "—")).replace("\n", "<br/>")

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
            Paragraph("<b>INVOICE</b>", styles["RightText"]),
        ],
        [
            Paragraph(safe_text(company.get("address")), styles["SmallText"]),
            Paragraph(
                f"Invoice: {safe_text(invoice.invoice_number)}",
                styles["RightText"],
            ),
        ],
        [
            Paragraph(safe_text(company.get("email")), styles["SmallText"]),
            Paragraph(
                f"Date: {safe_text(invoice.invoice_date)}",
                styles["RightText"],
            ),
        ],
        [
            Paragraph(safe_text(company.get("phone")), styles["SmallText"]),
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
            safe_text(
                payment.get("paymentDate")
                or payment.get("payment_date")
            ),
            safe_text(
                payment.get("paymentMethod")
                or payment.get("payment_method")
            ),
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
    return buffer.getvalue()


def get_export_queryset(request):
    """
    Return the logged-in user's invoices filtered by optional dates.
    Dates are inclusive and use invoice_date.
    """
    queryset = Invoice.objects.filter(
        user=request.user
    ).select_related("client").order_by(
        "invoice_date",
        "invoice_number",
    )

    from_value = request.query_params.get("from")
    to_value = request.query_params.get("to")

    if from_value:
        from_date = parse_date(from_value)

        if not from_date:
            raise ValidationError({
                "from": "Invalid date. Use YYYY-MM-DD."
            })

        queryset = queryset.filter(invoice_date__gte=from_date)

    if to_value:
        to_date = parse_date(to_value)

        if not to_date:
            raise ValidationError({
                "to": "Invalid date. Use YYYY-MM-DD."
            })

        queryset = queryset.filter(invoice_date__lte=to_date)

    if from_value and to_value:
        if from_date > to_date:
            raise ValidationError(
                "The start date cannot be after the end date."
            )

    return queryset, from_value, to_value


def create_invoice_zip(queryset, group_by_client=False):
    """Create a ZIP containing the generated invoice PDFs."""
    buffer = BytesIO()
    used_names = set()

    with ZipFile(buffer, "w", ZIP_DEFLATED) as archive:
        for invoice in queryset:
            invoice_filename = safe_filename(
                invoice.invoice_number
            ) + ".pdf"

            if group_by_client:
                if invoice.client:
                    client_name = (
                        invoice.client.name
                    )
                else:
                    client_name = (
                        (invoice.client_snapshot or {}).get("name")
                        or "Unassigned"
                    )

                folder = safe_filename(client_name)
                archive_filename = (
                    f"{folder}/{invoice_filename}"
                )
            else:
                archive_filename = invoice_filename

            # Avoid duplicate ZIP paths.
            original_name = archive_filename
            counter = 2

            while archive_filename.lower() in used_names:
                if group_by_client:
                    folder, filename = original_name.rsplit("/", 1)
                    stem = filename[:-4]
                    archive_filename = (
                        f"{folder}/{stem}_{counter}.pdf"
                    )
                else:
                    stem = original_name[:-4]
                    archive_filename = f"{stem}_{counter}.pdf"

                counter += 1

            used_names.add(archive_filename.lower())

            pdf_bytes = build_invoice_pdf(invoice)
            archive.writestr(archive_filename, pdf_bytes)

    buffer.seek(0)
    return buffer


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def download_invoice_pdf(request, pk):
    invoice = get_object_or_404(
        Invoice,
        pk=pk,
        user=request.user,
    )

    pdf_buffer = BytesIO(build_invoice_pdf(invoice))

    filename = safe_filename(invoice.invoice_number) + ".pdf"

    return FileResponse(
        pdf_buffer,
        as_attachment=True,
        filename=filename,
        content_type="application/pdf",
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def download_all_invoices_zip(request):
    queryset, from_value, to_value = get_export_queryset(request)

    if not queryset.exists():
        raise ValidationError(
            "No invoices were found for the selected date range."
        )

    zip_buffer = create_invoice_zip(
        queryset,
        group_by_client=True,
    )

    start_label = from_value or "all"
    end_label = to_value or "all"

    filename = (
        f"INVORA_All_Clients_{start_label}_to_{end_label}.zip"
    )

    response = HttpResponse(
        zip_buffer.getvalue(),
        content_type="application/zip",
    )

    response["Content-Disposition"] = (
        f'attachment; filename="{filename}"'
    )

    return response
