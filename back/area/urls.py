from django.urls import path

from . import views

urlpatterns = [
    path("areas/", views.areas),
    path("areas/<int:area_id>/", views.area_detail),
    path("areas/<int:area_id>/nodes/", views.create_node),
    path("areas/<int:area_id>/nodes/<int:node_id>/", views.node_detail),
    path(
        "webhooks/github/pull-request/<int:area_id>/",
        views.github_pull_request_webhook,
    ),
]
