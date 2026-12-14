from rest_framework import serializers

from .models import Area, AreaNode


class AreaNodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = AreaNode
        fields = ("id", "type", "position", "config", "parent", "parent_outcome")


class AreaSerializer(serializers.ModelSerializer):
    nodes = AreaNodeSerializer(many=True, read_only=True)

    class Meta:
        model = Area
        fields = (
            "id",
            "name",
            "description",
            "enabled",
            "nodes",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("created_at", "updated_at")
