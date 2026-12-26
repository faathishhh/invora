
from rest_framework import serializers

from .models import Client


class ClientSerializer(serializers.ModelSerializer):

    class Meta:
        model = Client

        fields = [
            "id",
            "name",
            "company",
            "email",
            "phone",
            "address",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate_email(self, value):
        user = self.context["request"].user

        existing_client = Client.objects.filter(
            user=user,
            email=value,
        )

        if self.instance:
            existing_client = existing_client.exclude(
                pk=self.instance.pk
            )

        if existing_client.exists():
            raise serializers.ValidationError(
                "You already have a client with this email."
            )

        return value
