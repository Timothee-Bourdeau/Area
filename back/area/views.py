from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from area.serializer import AreaNodeSerializer, AreaSerializer

from .models import Area
from .services import execute_area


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


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_node(request, area_id):
    area = get_object_or_404(Area, id=area_id, user=request.user)
    serializer = AreaNodeSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    node = serializer.save(area=area)
    return Response(AreaNodeSerializer(node).data, status=status.HTTP_201_CREATED)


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


@api_view(["POST"])
@permission_classes([AllowAny])
def github_pull_request_webhook(request, area_id):
    area = get_object_or_404(Area, id=area_id)
    github_event = request.headers.get("X-GitHub-Event")
    action = request.data.get("action")

    event = f"github.{github_event}.{action}" if github_event and action else ""
    executed = execute_area(area, event, request.data)
    return Response({"event": event, "executed": executed})
