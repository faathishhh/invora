
from django.urls import path

from .views import (
    InvoiceListCreateView,
    InvoiceDetailView,
    download_invoice_pdf,
    download_all_invoices_zip,
)

urlpatterns = [
    path(
        "",
        InvoiceListCreateView.as_view(),
        name="invoice-list-create",
    ),

    path(
        "export-all/",
        download_all_invoices_zip,
        name="invoice-export-all",
    ),

    path(
        "<int:pk>/",
        InvoiceDetailView.as_view(),
        name="invoice-detail",
    ),

    path(
        "<int:pk>/download-pdf/",
        download_invoice_pdf,
        name="invoice-download-pdf",
    ),
]
