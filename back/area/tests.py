from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core import mail
from django.test import TestCase
from rest_framework.test import APIClient

from .models import Area, AreaNode


class PullRequestWorkflowTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            email="owner@example.com",
            username="owner",
            password="StrongMvpPass!12",
        )
        self.area = Area.objects.create(
            name="Merged pull request notifications",
            description="Notify Discord and email when a pull request is merged",
            user=self.user,
        )

        trigger = AreaNode.objects.create(
            area=self.area,
            type=AreaNode.Type.TRIGGER,
            position=0,
            config={"event": "github.pull_request.closed"},
        )
        condition = AreaNode.objects.create(
            area=self.area,
            parent=trigger,
            type=AreaNode.Type.CONDITION,
            position=1,
            parent_outcome=AreaNode.Outcome.TRUE,
            config={
                "field": "pull_request.merged",
                "operator": "equals",
                "value": True,
            },
        )
        AreaNode.objects.create(
            area=self.area,
            parent=condition,
            type=AreaNode.Type.REACTION,
            position=2,
            config={
                "service": "discord",
                "webhook_url": "https://discord.example/webhook",
            },
        )
        AreaNode.objects.create(
            area=self.area,
            parent=condition,
            type=AreaNode.Type.REACTION,
            position=3,
            config={
                "service": "email",
                "recipients": ["team@example.com"],
            },
        )

    @patch("urllib.request.urlopen")
    def test_merged_pull_request_runs_discord_and_email(self, mock_urlopen):
        response = APIClient().post(
            f"/webhooks/github/pull-request/{self.area.id}/",
            {
                "action": "closed",
                "pull_request": {
                    "title": "Add pull request workflow",
                    "html_url": "https://github.example/pull/42",
                    "merged": True,
                },
            },
            format="json",
            HTTP_X_GITHUB_EVENT="pull_request",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["executed"], ["discord", "email"])
        mock_urlopen.assert_called_once()
        self.assertEqual(len(mail.outbox), 1)

    @patch("urllib.request.urlopen")
    def test_closed_without_merge_runs_no_reaction(self, mock_urlopen):
        response = APIClient().post(
            f"/webhooks/github/pull-request/{self.area.id}/",
            {
                "action": "closed",
                "pull_request": {
                    "title": "Abandoned pull request",
                    "html_url": "https://github.example/pull/43",
                    "merged": False,
                },
            },
            format="json",
            HTTP_X_GITHUB_EVENT="pull_request",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["executed"], [])
        mock_urlopen.assert_not_called()
        self.assertEqual(len(mail.outbox), 0)
