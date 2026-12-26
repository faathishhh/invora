
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),

    # Authentication
    path("api/auth/", include("accounts.urls")),

    # Clients
    path("api/clients/", include("clients.urls")),

    # Invoices
    path("api/invoices/", include("invoices.urls")),

    # Payments
    path("api/payments/", include("payments.urls")),
    #settings
    
    path("api/business/", include("business.urls")),
]
