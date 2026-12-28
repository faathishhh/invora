
from django.http import HttpResponse
from django.shortcuts import get_object_or_404

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import ValidationError

from .models import Client
from .serializers import ClientSerializer

from invoices.views import (
    get_export_queryset,
    create_invoice_zip,
    safe_filename,
)


class ClientListCreateView(generics.ListCreateAPIView):

    serializer_class = ClientSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Client.objects.filter(
            user=self.request.user
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class ClientDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = ClientSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Client.objects.filter(
            user=self.request.user
        )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def download_client_invoices_zip(request, pk):

    # Verify that this client belongs to the logged-in user.
    client = get_object_or_404(
        Client,
        pk=pk,
        user=request.user,
    )

    # Apply the optional date filters.
    queryset, from_value, to_value = get_export_queryset(request)

    # Include only invoices linked to this client.
    queryset = queryset.filter(client=client)

    if not queryset.exists():
        raise ValidationError(
            "No invoices were found for this client in the selected date range."
        )

    # Generate ZIP with individual PDF files.
    zip_buffer = create_invoice_zip(
        queryset,
        group_by_client=False,
    )

    start_label = from_value or "all"
    end_label = to_value or "all"

    client_name = safe_filename(client.name)

    filename = (
        f"INVORA_{client_name}_Invoices_"
        f"{start_label}_to_{end_label}.zip"
    )

    response = HttpResponse(
        zip_buffer.getvalue(),
        content_type="application/zip",
    )

    response["Content-Disposition"] = (
        f'attachment; filename="{filename}"'
    )

    return response
