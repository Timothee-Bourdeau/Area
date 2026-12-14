from django.contrib.auth import authenticate
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from user.serializer import (
    LoginSerializer,
    MeSerializer,
    RegisterSerializer,
    TokenSerializer,
)


@extend_schema(
    request=RegisterSerializer,
    responses={201: RegisterSerializer},
)
@api_view(["POST"])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data, status=201)


@extend_schema(
    request=LoginSerializer,
    responses={
        200: TokenSerializer,
        401: OpenApiResponse(description="Identifiants invalides"),
    },
)
@api_view(["POST"])
@permission_classes([AllowAny])
def login(request):
    user = authenticate(
        request, email=request.data.get("email"), password=request.data.get("password")
    )
    if user is None:
        return Response({"detail": "Invalid credentials."}, status=401)
    token, _ = Token.objects.get_or_create(user=user)
    return Response({"token": "Token " + token.key})


@extend_schema(responses={200: MeSerializer})
@api_view(["GET"])
@permission_classes([IsAuthenticated])
def me(request):
    return Response({"email": request.user.email})
