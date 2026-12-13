import json
import urllib.request
from typing import Any

from django.core.mail import send_mail

from .models import Area, AreaNode


def get_payload_value(payload: dict[str, Any], field: str) -> Any:
    value: Any = payload
    for part in field.split("."):
        if isinstance(value, dict):
            value = value.get(part)
        else:
            return None
    return value


def evaluate_condition(node: AreaNode, payload: dict[str, Any]) -> bool:
    config = node.config
    actual = get_payload_value(payload, config.get("field", ""))

    if config.get("operator", "equals") == "equals":
        return actual == config.get("value")
    if config.get("operator") == "not_equals":
        return actual != config.get("value")
    return False


def execute_reaction(node: AreaNode, payload: dict[str, Any]) -> str:
    reaction = node.config.get("service")
    pull_request = payload.get("pull_request", {})

    if reaction == "discord":
        message = {
            "content": (
                f"Pull request merged: **{pull_request.get('title', 'Untitled PR')}**\n"
                f"{pull_request.get('html_url', '')}"
            )
        }
        webhook_url = node.config["webhook_url"].replace(
            "https://discord.com", "https://discordapp.com"
        )
        request = urllib.request.Request(
            webhook_url,
            data=json.dumps(message).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "User-Agent": "AREA-Backend/1.0",
            },
            method="POST",
        )
        with urllib.request.urlopen(request, timeout=10):
            pass
        return "discord"

    if reaction == "email":
        send_mail(
            subject=node.config.get("subject", "Pull request merged"),
            message=(
                f"{pull_request.get('title', 'Untitled PR')}\n"
                f"{pull_request.get('html_url', '')}"
            ),
            from_email=None,
            recipient_list=node.config["recipients"],
            fail_silently=False,
        )
        return "email"

    raise ValueError(f"Unknown reaction service: {reaction}")


def execute_area(area: Area, event: str, payload: dict[str, Any]) -> list[str]:
    if not area.enabled:
        return []

    trigger = (
        area.nodes.filter(type=AreaNode.Type.TRIGGER)
        .filter(config__event=event)
        .first()
    )
    if trigger is None:
        return []

    executed: list[str] = []
    conditions = area.nodes.filter(parent=trigger, type=AreaNode.Type.CONDITION)

    for condition in conditions:
        if not evaluate_condition(condition, payload):
            continue

        reactions = area.nodes.filter(parent=condition, type=AreaNode.Type.REACTION)
        for reaction in reactions:
            executed.append(execute_reaction(reaction, payload))

    return executed
