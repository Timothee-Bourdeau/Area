from typing import Any

from .errors import NodeConfigurationError
from .execution import execute_area
from .models import Area, AreaNode
from .node_registry import MANUAL_TRIGGER_KEY, get_node_key


def handle_trigger(trigger: AreaNode) -> bool:
    if trigger.type != AreaNode.Type.TRIGGER:
        raise NodeConfigurationError("Expected a trigger node")

    node_key = get_node_key(trigger)
    if node_key == MANUAL_TRIGGER_KEY:
        return True

    raise NodeConfigurationError(f"Unsupported trigger node: {node_key}")


def handle_area(area: Area, payload: dict[str, Any]) -> list[str]:
    if not area.enabled:
        return []

    triggers = list(area.nodes.filter(type=AreaNode.Type.TRIGGER))
    if not triggers:
        raise NodeConfigurationError(f"Area {area.name} does not have any trigger")

    trigger = triggers[0]
    if not handle_trigger(trigger):
        return []

    return execute_area(area, trigger, payload)
