from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from area.serializer import AreaNodeSerializer, AreaSerializer

from .errors import NodeConfigurationError
from .models import Area
from .triggers import handle_area


@extend_schema(
    methods=["GET"],
    responses={200: AreaSerializer(many=True)},
)
@extend_schema(
    methods=["POST"],
    request=AreaSerializer,
    responses={201: AreaSerializer},
)
@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def areas(request):
    if request.method == "GET":
        queryset = Area.objects.filter(user=request.user).prefetch_related("nodes")
        return Response(AreaSerializer(queryset, many=True).data)

    serializer = AreaSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    area = serializer.save(user=request.user)
    return Response(AreaSerializer(area).data, status=status.HTTP_201_CREATED)


@extend_schema(methods=["GET"], responses={200: AreaSerializer})
@extend_schema(
    methods=["PUT", "PATCH"], request=AreaSerializer, responses={200: AreaSerializer}
    )
@extend_schema(methods=["DELETE"], responses={204: None})
@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def area_detail(request, area_id):
    area = get_object_or_404(Area, id=area_id, user=request.user)

    if request.method == "GET":
        return Response(AreaSerializer(area).data)
    if request.method == "DELETE":
        area.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    serializer = AreaSerializer(
        area, data=request.data, partial=request.method == "PATCH"
    )
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(AreaSerializer(serializer.instance).data)


@extend_schema(request=AreaNodeSerializer, responses={201: AreaNodeSerializer})
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_node(request, area_id):
    area = get_object_or_404(Area, id=area_id, user=request.user)
    serializer = AreaNodeSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    node = serializer.save(area=area)
    return Response(AreaNodeSerializer(node).data, status=status.HTTP_201_CREATED)


@extend_schema(methods=["GET"], responses={200: AreaNodeSerializer})
@extend_schema(
    methods=["PUT", "PATCH"],
    request=AreaNodeSerializer,
    responses={200: AreaNodeSerializer},
)
@extend_schema(methods=["DELETE"], responses={204: None})
@api_view(["GET", "PUT", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def node_detail(request, area_id, node_id):
    area = get_object_or_404(Area, id=area_id, user=request.user)
    node = get_object_or_404(area.nodes, id=node_id)

    if request.method == "GET":
        return Response(AreaNodeSerializer(node).data)
    if request.method == "DELETE":
        node.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    serializer = AreaNodeSerializer(
        node,
        data=request.data,
        partial=request.method == "PATCH",
    )
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(AreaNodeSerializer(serializer.instance).data)


@extend_schema(
    request=None,
    responses={
        200: {"type": "object", "properties": {"executed": {"type": "boolean"}}},
        400: OpenApiResponse(description="Configuration de nœud invalide"),
    },
)
@api_view(["POST"])
@permission_classes([IsAuthenticated])
def run_area(request, area_id):
    area = get_object_or_404(Area, id=area_id, user=request.user)
    try:
        executed = handle_area(area, request.data)
    except NodeConfigurationError as error:
        raise ValidationError({"detail": str(error)}) from error
    return Response({"executed": executed})
