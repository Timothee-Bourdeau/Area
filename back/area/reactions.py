import json
from urllib.error import URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

from django.core.mail import send_mail

from .errors import NodeConfigurationError
from .models import AreaNode
from .node_registry import DISCORD_REACTION_KEY, EMAIL_REACTION_KEY, get_node_key


def email_reaction(node: AreaNode):
    config = node.config
    recipients = config.get("recipients")
    subject = config.get("subject", "AREA notification")
    message = config.get("message")

    if not isinstance(recipients, list) or not recipients:
        raise NodeConfigurationError("Email reaction requires at least one recipient")
    if not isinstance(subject, str) or not isinstance(message, str):
        raise NodeConfigurationError("Email reaction requires a subject and message")

    send_mail(
        subject=subject,
        message=message,
        from_email=None,
        recipient_list=recipients,
        fail_silently=False,
    )
    return "email"


def discord_reaction(node: AreaNode) -> str:
    webhook_url = node.config.get("webhook_url")
    message = node.config.get("message")
    parsed_url = urlparse(webhook_url) if isinstance(webhook_url, str) else None
    if (
        parsed_url is None
        or parsed_url.scheme != "https"
        or parsed_url.hostname != "discord.com"
        or parsed_url.netloc not in ("discord.com", "discord.com:443")
        or not parsed_url.path.startswith("/api/webhooks/")
        or not isinstance(message, str)
        or not message.strip()
        or len(message) > 2000
    ):
        raise NodeConfigurationError(
            "Discord reaction requires a valid webhook URL and message"
        )

    request = Request(
        webhook_url,
        data=json.dumps({"content": message}).encode(),
        headers={
            "Content-Type": "application/json",
            "User-Agent": "AREA/1.0",
        },
        method="POST",
    )
    try:
        with urlopen(request, timeout=10):
            pass
    except (URLError, TimeoutError) as error:
        raise NodeConfigurationError("Could not send message to Discord") from error
    return "discord"


def execute_reaction(node: AreaNode) -> str:
    node_key = get_node_key(node)
    if node_key == EMAIL_REACTION_KEY:
        return email_reaction(node)
    if node_key == DISCORD_REACTION_KEY:
        return discord_reaction(node)
    raise NodeConfigurationError(f"Unsupported reaction node: {node_key}")
