
from django.urls import path

from .views import (
    InvoiceListCreateView,
    InvoiceDetailView,
    download_invoice_pdf,
)

urlpatterns = [
    path("", InvoiceListCreateView.as_view(), name="invoice-list-create"),
    path("<int:pk>/", InvoiceDetailView.as_view(), name="invoice-detail"),
    path("<int:pk>/download-pdf/", download_invoice_pdf, name="invoice-download-pdf"),
]
