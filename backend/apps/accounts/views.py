from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import AccountProfile
from .serializers import AccountProfileSerializer


class MeProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = AccountProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        profile, _ = AccountProfile.objects.get_or_create(user=self.request.user)
        return profile
