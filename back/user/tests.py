from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient


class AuthenticationApiTests(TestCase):
    def test_register_and_login_returns_token(self):
        client = APIClient()
        email = "new-user@example.com"
        password = "StrongMvpPass!12"
        username = "new-user"

        registration = client.post(
            "/auth/register/",
            {"email": email, "password": password, "username": username},
            format="json",
        )
        login = client.post(
            "/auth/login/",
            {"email": email, "password": password},
            format="json",
        )

        self.assertEqual(registration.status_code, 201)
        self.assertEqual(login.status_code, 200)
        self.assertIn("token", login.data)
        user = get_user_model().objects.get(email=email)
        self.assertTrue(user.check_password(password))
