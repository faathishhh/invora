
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer


from .models import User


class UserSerializer(serializers.ModelSerializer):

    name = serializers.SerializerMethodField()
    role = serializers.SerializerMethodField()

    class Meta:
        model = User

        fields = [
            "id",
            "name",
            "email",
            "role",
        ]

        read_only_fields = fields

    def get_name(self, obj):
        full_name = obj.get_full_name()
        return full_name if full_name else obj.email

    def get_role(self, obj):
        return "admin" if obj.is_staff or obj.is_superuser else "user"


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):

    def validate(self, attrs):
        data = super().validate(attrs)

        data["user"] = UserSerializer(self.user).data

        return data
