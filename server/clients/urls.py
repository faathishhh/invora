
from django.urls import path

from .views import (
    ClientListCreateView,
    ClientDetailView,
    download_client_invoices_zip,
)


urlpatterns = [
    path(
        "",
        ClientListCreateView.as_view(),
        name="client-list-create",
    ),

    path(
        "<int:pk>/invoices/export/",
        download_client_invoices_zip,
        name="client-invoices-export",
    ),

    path(
        "<int:pk>/",
        ClientDetailView.as_view(),
        name="client-detail",
    ),
]
