
from django.conf import settings
from django.db import models


class BusinessProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="business_profile",
    )

    name = models.CharField(max_length=255, default="INVORA")
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=30, blank=True)
    address = models.TextField(blank=True)
    website = models.CharField(max_length=255, blank=True)
    tax_number = models.CharField(max_length=100, blank=True)

    # Stores the uploaded logo as a data URL, matching your current frontend.
    logo = models.TextField(blank=True)

    bank_name = models.CharField(max_length=255, blank=True)
    account_name = models.CharField(max_length=255, blank=True)
    account_number = models.CharField(max_length=100, blank=True)
    ifsc_code = models.CharField(max_length=30, blank=True)
    upi_id = models.CharField(max_length=100, blank=True)

    payment_terms = models.TextField(blank=True)
    footer = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.name} - {self.user.email}"
