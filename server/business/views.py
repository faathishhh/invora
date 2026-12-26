
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import BusinessProfile
from .serializers import BusinessProfileSerializer


class BusinessProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = BusinessProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        profile, created = BusinessProfile.objects.get_or_create(
            user=self.request.user,
            defaults={"name": "INVORA"},
        )
        return profile
