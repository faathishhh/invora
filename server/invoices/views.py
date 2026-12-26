
from django.db import transaction
from django.utils import timezone
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import Invoice
from .serializers import InvoiceSerializer


class InvoiceListCreateView(generics.ListCreateAPIView):
    serializer_class = InvoiceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Invoice.objects.filter(user=self.request.user)

    @transaction.atomic
    def perform_create(self, serializer):
        invoice_number = serializer.validated_data.get("invoice_number")

        if not invoice_number:
            year = timezone.localdate().year
            prefix = f"INV-{year}-"

            existing_numbers = Invoice.objects.filter(
                user=self.request.user,
                invoice_number__startswith=prefix,
            ).values_list("invoice_number", flat=True)

            highest_number = 0

            for number in existing_numbers:
                try:
                    sequence = int(number.rsplit("-", 1)[-1])
                    highest_number = max(highest_number, sequence)
                except (ValueError, IndexError):
                    continue

            invoice_number = f"{prefix}{highest_number + 1:03d}"

        serializer.save(
            user=self.request.user,
            invoice_number=invoice_number,
        )


class InvoiceDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = InvoiceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Invoice.objects.filter(user=self.request.user)
