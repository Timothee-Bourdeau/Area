from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Literal

from .errors import NodeConfigurationError

if TYPE_CHECKING:
    from .models import AreaNode

FieldType = Literal["string", "integer", "boolean", "string_list"]

MANUAL_TRIGGER_KEY = "manual"
COMPARE_CONDITION_KEY = "condition.compare"
EMAIL_REACTION_KEY = "email.send"
DISCORD_REACTION_KEY = "discord.webhook"


@dataclass(frozen=True)
class ConfigField:
    name: str
    type: FieldType
    description: str
    required: bool = True
    default: str | int | bool | None = None
    options: tuple[str, ...] = ()
    sensitive: bool = False


@dataclass(frozen=True)
class NodeDefinition:
    key: str
    type: str
    name: str
    description: str
    config_fields: tuple[ConfigField, ...]


NODE_REGISTRY: dict[str, NodeDefinition] = {
    MANUAL_TRIGGER_KEY: NodeDefinition(
        key=MANUAL_TRIGGER_KEY,
        type="trigger",
        name="Manual",
        description="Triggered manually.",
        config_fields=(),
    ),
    COMPARE_CONDITION_KEY: NodeDefinition(
        key=COMPARE_CONDITION_KEY,
        type="condition",
        name="Compare a value",
        description="Compare a field in the event to a value.",
        config_fields=(
            ConfigField(
                name="field",
                type="string",
                description="Path to a field in the manual input payload.",
            ),
            ConfigField(
                name="operator",
                type="string",
                description="Comparison operator.",
                options=("equals", "not_equals"),
            ),
            ConfigField(
                name="value",
                type="string",
                description="Expected value.",
            ),
        ),
    ),
    EMAIL_REACTION_KEY: NodeDefinition(
        key=EMAIL_REACTION_KEY,
        type="reaction",
        name="Send an email",
        description="Sends a notification by email.",
        config_fields=(
            ConfigField(
                name="recipients",
                type="string_list",
                description="Email addresses of the recipients.",
            ),
            ConfigField(
                name="subject",
                type="string",
                description="Subject of the message.",
                required=False,
                default="AREA notification",
            ),
            ConfigField(
                name="message",
                type="string",
                description="Body of the email.",
            ),
        ),
    ),
    DISCORD_REACTION_KEY: NodeDefinition(
        key=DISCORD_REACTION_KEY,
        type="reaction",
        name="Send a Discord message",
        description="Posts a message using a Discord webhook.",
        config_fields=(
            ConfigField(
                name="webhook_url",
                type="string",
                description="Discord webhook URL.",
                sensitive=True,
            ),
            ConfigField(
                name="message",
                type="string",
                description="Message to post.",
            ),
        ),
    ),
}


def get_node_key(node: AreaNode) -> str:
    key = node.config.get("key")
    if not isinstance(key, str):
        raise NodeConfigurationError("Node configuration must include a string key")

    definition = NODE_REGISTRY.get(key)
    if definition is None:
        raise NodeConfigurationError(f"Unknown node definition: {key}")
    if definition.type != node.type:
        raise NodeConfigurationError(
            f"Node definition {key} does not match type {node.type}"
        )

    return key
