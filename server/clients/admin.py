
from django.contrib import admin

from .models import Client


@admin.register(Client)
class ClientAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "company",
        "email",
        "phone",
        "user",
        "created_at",
    )

    search_fields = (
        "name",
        "company",
        "email",
        "phone",
    )

    list_filter = ("created_at",)
