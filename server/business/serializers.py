
from rest_framework import serializers
from .models import BusinessProfile


class BusinessProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = BusinessProfile
        exclude = ["user"]
        read_only_fields = ["id", "created_at", "updated_at"]
