from django.core.mail import send_mail

from .errors import NodeConfigurationError
from .models import AreaNode
from .node_registry import EMAIL_REACTION_KEY, get_node_key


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


def execute_reaction(node: AreaNode) -> str:
    node_key = get_node_key(node)
    if node_key == EMAIL_REACTION_KEY:
        return email_reaction(node)
    raise NodeConfigurationError(f"Unsupported reaction node: {node_key}")
