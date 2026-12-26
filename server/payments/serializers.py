
from rest_framework import serializers
from .models import Payment


class PaymentSerializer(serializers.ModelSerializer):

    invoice_number = serializers.CharField(
        source="invoice.invoice_number",
        read_only=True,
    )

    class Meta:
        model = Payment
        fields = [
            "id",
            "invoice",
            "invoice_number",
            "amount",
            "payment_date",
            "payment_method",
            "reference",
            "notes",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "invoice_number",
            "created_at",
            "updated_at",
        ]

    def validate_invoice(self, invoice):
        request = self.context.get("request")

        if request and invoice.user_id != request.user.id:
            raise serializers.ValidationError(
                "You cannot record a payment for this invoice."
            )

        return invoice

    def validate(self, attrs):
        invoice = attrs.get("invoice")
        amount = attrs.get("amount")

        if invoice and amount is not None:
            if amount > invoice.balance:
                raise serializers.ValidationError({
                    "amount": "Payment cannot exceed the outstanding balance."
                })

            if invoice.status in ["Draft", "Cancelled"]:
                raise serializers.ValidationError({
                    "invoice": "Payments cannot be recorded for draft or cancelled invoices."
                })

        return attrs
