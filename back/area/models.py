from django.conf import settings
from django.db import models


class Area(models.Model):
    name = models.CharField(max_length=100)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="areas"
    )
    description = models.TextField()
    enabled = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class AreaNode(models.Model):
    class Type(models.TextChoices):
        TRIGGER = "trigger", "Trigger"
        REACTION = "reaction", "Reaction"
        CONDITION = "condition", "Condition"

    class Outcome(models.TextChoices):
        TRUE = "true", "True"
        FALSE = "false", "False"

    area = models.ForeignKey(Area, on_delete=models.CASCADE, related_name="nodes")
    parent = models.ForeignKey(
        "self", null=True, blank=True, on_delete=models.CASCADE, related_name="children"
    )
    type = models.CharField(max_length=20, choices=Type.choices)
    position = models.PositiveIntegerField()
    config = models.JSONField(default=dict)
    parent_outcome = models.CharField(
        max_length=5, choices=Outcome.choices, null=True, blank=True
    )
