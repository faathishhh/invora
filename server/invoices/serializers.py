
from rest_framework import serializers
from .models import Invoice
from clients.models import Client


class InvoiceSerializer(serializers.ModelSerializer):

    class Meta:
        model = Invoice
        fields = "__all__"
        read_only_fields = [
            "id",
            "user",
            "created_at",
            "updated_at",
        ]
        extra_kwargs = {
            "invoice_number": {
                "required": False,
                "allow_blank": True,
            }
        }

    def validate_invoice_number(self, value):
        if not value:
            return value

        user = self.context["request"].user

        existing = Invoice.objects.filter(
            user=user,
            invoice_number=value,
        )

        if self.instance:
            existing = existing.exclude(pk=self.instance.pk)

        if existing.exists():
            raise serializers.ValidationError(
                "This invoice number already exists."
            )

        return value

    def validate_client(self, value):
        if value is not None:
            user = self.context["request"].user

            if not Client.objects.filter(
                id=value.id,
                user=user,
            ).exists():
                raise serializers.ValidationError(
                    "You cannot select another user's client."
                )

        return value

    def validate(self, attrs):
        invoice_date = attrs.get(
            "invoice_date",
            getattr(self.instance, "invoice_date", None),
        )

        due_date = attrs.get(
            "due_date",
            getattr(self.instance, "due_date", None),
        )

        if invoice_date and due_date and due_date < invoice_date:
            raise serializers.ValidationError({
                "due_date": "Due date cannot be earlier than invoice date."
            })

        return attrs


class InvoiceListSerializer(InvoiceSerializer):

    def to_representation(self, instance):
        data = super().to_representation(instance)

        company_snapshot = data.get("company_snapshot")

        if isinstance(company_snapshot, dict):
            company_snapshot = company_snapshot.copy()
            company_snapshot.pop("logo", None)

            data["company_snapshot"] = company_snapshot

        return data
