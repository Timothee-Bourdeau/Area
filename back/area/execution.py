from typing import Any

from .conditions import evaluate_condition
from .errors import NodeConfigurationError
from .models import Area, AreaNode
from .reactions import execute_reaction


def _get_successor(
    area: Area, node: AreaNode, outcome: str | None = None
) -> AreaNode | None:
    children = area.nodes.filter(parent=node).order_by("position")
    if node.type == AreaNode.Type.CONDITION:
        successors = list(children.filter(parent_outcome=outcome))
    else:
        successors = list(children.filter(parent_outcome__isnull=True))

    if len(successors) > 1:
        if node.type == AreaNode.Type.CONDITION:
            raise NodeConfigurationError(
                f"Condition branch {outcome} has multiple successors"
            )
        if node.type == AreaNode.Type.TRIGGER:
            raise NodeConfigurationError("Trigger must have exactly one successor")
        raise NodeConfigurationError("Reaction must have at most one successor")

    return successors[0] if successors else None


def execute_area(area: Area, trigger: AreaNode, payload: dict[str, Any]) -> list[str]:
    executed: list[str] = []
    visited: set[int] = set()
    condition_seen = False
    current = trigger

    while True:
        if current.pk in visited:
            raise NodeConfigurationError("Workflow contains a node cycle")
        visited.add(current.pk)

        if current.type == AreaNode.Type.TRIGGER:
            successor = _get_successor(area, current)
            if successor is None:
                raise NodeConfigurationError("Trigger must have exactly one successor")
            current = successor
            continue

        if current.type == AreaNode.Type.CONDITION:
            if condition_seen:
                raise NodeConfigurationError("Conditions cannot be nested")
            condition_seen = True
            outcome = (
                AreaNode.Outcome.TRUE
                if evaluate_condition(current, payload)
                else AreaNode.Outcome.FALSE
            )
            current = _get_successor(area, current, outcome)
            if current is None:
                break
            continue

        if current.type == AreaNode.Type.REACTION:
            executed.append(execute_reaction(current))
            current = _get_successor(area, current)
            if current is None:
                break
            continue

        raise NodeConfigurationError(f"Unsupported node type: {current.type}")

    return executed
