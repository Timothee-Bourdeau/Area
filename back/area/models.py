from django.db import models

# Create your models here.


class Area(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField()
    enabled = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
