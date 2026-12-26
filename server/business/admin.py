
from django.contrib import admin
from .models import BusinessProfile


@admin.register(BusinessProfile)
class BusinessProfileAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "email", "user", "updated_at")
    search_fields = ("name", "email", "user__email")
    readonly_fields = ("created_at", "updated_at")
