
from django.conf import settings
from django.db import models


class Invoice(models.Model):

    STATUS_CHOICES = [
        ("Draft", "Draft"),
        ("Pending", "Pending"),
        ("Paid", "Paid"),
        ("Partially Paid", "Partially Paid"),
        ("Overdue", "Overdue"),
        ("Cancelled", "Cancelled"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="invoices",
    )

    # Invoice identification
    invoice_number = models.CharField(max_length=50)

    # Client information
    client = models.ForeignKey(
        "clients.Client",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="invoices",
    )

    client_snapshot = models.JSONField(default=dict)

    # Company information saved at invoice creation
    company_snapshot = models.JSONField(default=dict)

    # Invoice dates
    invoice_date = models.DateField()
    due_date = models.DateField()

    payment_terms = models.CharField(max_length=255, blank=True)

    # Invoice items and calculations
    items = models.JSONField(default=list)

    discount_type = models.CharField(
        max_length=20,
        default="percentage",
    )

    discount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    subtotal = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    discount_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    taxable_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    tax_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    grand_total = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    # Payment information
    amount_paid = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    balance = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Draft",
    )

    payments = models.JSONField(default=list)

    # Additional invoice information
    notes = models.TextField(blank=True)
    terms = models.TextField(blank=True)

    invoice_type = models.CharField(
        max_length=50,
        default="Standard",
    )

    # Craft.js designer layout
    design = models.JSONField(default=dict)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "invoice_number"],
                name="unique_invoice_number_per_user",
            )
        ]

    def __str__(self):
        return self.invoice_number
