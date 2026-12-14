from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core import mail
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from .models import Area, AreaNode


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class ManualWorkflowTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            email="owner@example.com",
            username="owner",
            password="test-password",
        )
        self.area = Area.objects.create(
            name="Manual notification",
            description="Send an email when the input is approved",
            user=self.user,
        )
        trigger = AreaNode.objects.create(
            area=self.area,
            type=AreaNode.Type.TRIGGER,
            position=0,
            config={"key": "manual"},
        )
        condition = AreaNode.objects.create(
            area=self.area,
            parent=trigger,
            type=AreaNode.Type.CONDITION,
            position=1,
            config={
                "key": "condition.compare",
                "field": "status",
                "operator": "equals",
                "value": "approved",
            },
        )
        reaction = AreaNode.objects.create(
            area=self.area,
            parent=condition,
            type=AreaNode.Type.REACTION,
            position=2,
            parent_outcome=AreaNode.Outcome.TRUE,
            config={
                "key": "email.send",
                "recipients": ["team@example.com"],
                "subject": "Approval",
                "message": "The request was approved.",
            },
        )
        for position in range(3, 6):
            reaction = AreaNode.objects.create(
                area=self.area,
                parent=reaction,
                type=AreaNode.Type.REACTION,
                position=position,
                config={
                    "key": "email.send",
                    "recipients": ["team@example.com"],
                    "subject": "Approval",
                    "message": "The request was approved.",
                },
            )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def test_manual_run_sends_email_when_condition_matches(self):
        response = self.client.post(
            f"/areas/{self.area.id}/run/",
            {"status": "approved"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["executed"], ["email"] * 4)
        self.assertEqual(len(mail.outbox), 4)
        self.assertEqual(mail.outbox[0].subject, "Approval")
        self.assertEqual(mail.outbox[0].body, "The request was approved.")

    def test_manual_run_skips_email_when_condition_does_not_match(self):
        response = self.client.post(
            f"/areas/{self.area.id}/run/",
            {"status": "rejected"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["executed"], [])
        self.assertEqual(len(mail.outbox), 0)

    def test_manual_run_requires_authentication(self):
        response = APIClient().post(
            f"/areas/{self.area.id}/run/",
            {"status": "approved"},
            format="json",
        )

        self.assertEqual(response.status_code, 401)
        self.assertEqual(len(mail.outbox), 0)

    def test_manual_run_returns_error_when_trigger_is_missing(self):
        self.area.nodes.all().delete()

        response = self.client.post(
            f"/areas/{self.area.id}/run/",
            {"status": "approved"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(
            response.data["detail"],
            f"Area {self.area.name} does not have any trigger",
        )
        self.assertEqual(len(mail.outbox), 0)


class DiscordReactionTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            email="discord@example.com",
            username="discord-user",
            password="test-password",
        )
        self.area = Area.objects.create(
            name="Discord", description="Discord test", user=self.user
        )
        trigger = AreaNode.objects.create(
            area=self.area,
            type=AreaNode.Type.TRIGGER,
            position=0,
            config={"key": "manual"},
        )
        AreaNode.objects.create(
            area=self.area,
            parent=trigger,
            type=AreaNode.Type.REACTION,
            position=1,
            config={
                "key": "discord.webhook",
                "webhook_url": "https://discord.com/api/webhooks/123/token",
                "message": "Hello Discord",
            },
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    @patch("area.reactions.urlopen")
    def test_run_sends_discord_reaction(self, urlopen):
        response = self.client.post(f"/areas/{self.area.id}/run/", {}, format="json")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["executed"], ["discord"])
        urlopen.assert_called_once()
        request = urlopen.call_args.args[0]
        self.assertEqual(request.method, "POST")
        self.assertIn(b"Hello Discord", request.data)
