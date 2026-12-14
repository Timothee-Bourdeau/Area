from typing import Any

from .errors import NodeConfigurationError
from .models import AreaNode
from .node_registry import COMPARE_CONDITION_KEY, get_node_key


def get_payload_value(payload: dict[str, Any], field: str) -> Any:
    value: Any = payload
    for part in field.split("."):
        if isinstance(value, dict):
            value = value.get(part)
        else:
            return None
    return value


def evaluate_condition(node: AreaNode, payload: dict[str, Any]) -> bool:
    node_key = get_node_key(node)
    if node_key != COMPARE_CONDITION_KEY:
        raise NodeConfigurationError(f"Unsupported condition node: {node_key}")

    config = node.config
    actual = get_payload_value(payload, config.get("field", ""))
    operator = config.get("operator", "equals")

    if operator == "equals":
        return actual == config.get("value")
    if operator == "not_equals":
        return actual != config.get("value")
    raise NodeConfigurationError(f"Unsupported condition operator: {operator}")
