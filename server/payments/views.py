
from decimal import Decimal

from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import generics, serializers
from rest_framework.permissions import IsAuthenticated

from invoices.models import Invoice
from .models import Payment
from .serializers import PaymentSerializer


class PaymentListCreateView(generics.ListCreateAPIView):
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Payment.objects.filter(
            user=self.request.user
        ).select_related("invoice")

    @transaction.atomic
    def perform_create(self, serializer):
        invoice_data = serializer.validated_data["invoice"]

        # Lock the invoice to prevent simultaneous payments
        invoice = get_object_or_404(
            Invoice.objects.select_for_update(),
            pk=invoice_data.pk,
            user=self.request.user,
        )

        amount = serializer.validated_data["amount"]

        if invoice.status in ["Draft", "Cancelled"]:
            raise serializers.ValidationError({
                "invoice": "Payments cannot be recorded for draft or cancelled invoices."
            })

        if amount > invoice.balance:
            raise serializers.ValidationError({
                "amount": "Payment cannot exceed the outstanding balance."
            })

        payment = serializer.save(
            user=self.request.user,
            invoice=invoice,
        )

        invoice.amount_paid += amount
        invoice.balance = max(
            invoice.grand_total - invoice.amount_paid,
            Decimal("0.00"),
        )

        if invoice.balance == Decimal("0.00"):
            invoice.status = "Paid"
        elif invoice.amount_paid > Decimal("0.00"):
            invoice.status = "Partially Paid"
        else:
            invoice.status = "Pending"

        # Keep the existing invoice payment JSON in sync
        invoice.payments.append({
            "id": payment.id,
            "amount": str(payment.amount),
            "paymentDate": payment.payment_date.isoformat(),
            "paymentMethod": payment.payment_method,
            "reference": payment.reference,
            "notes": payment.notes,
        })

        invoice.save(update_fields=[
            "amount_paid",
            "balance",
            "status",
            "payments",
            "updated_at",
        ])
