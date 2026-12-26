
from django.contrib import admin
from .models import Invoice


@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):
    list_display = (
        "invoice_number",
        "user",
        "invoice_date",
        "due_date",
        "grand_total",
        "amount_paid",
        "status",
        "created_at",
    )

    search_fields = (
        "invoice_number",
        "user__email",
    )

    list_filter = (
        "status",
        "invoice_date",
        "due_date",
    )

    readonly_fields = (
        "created_at",
        "updated_at",
    )
