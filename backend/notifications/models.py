from django.conf import settings
from django.db import models


class Notification(models.Model):
    class Category(models.TextChoices):
        PBVP = 'PBVP', 'PBVP'
        TIMESHEET = 'TIMESHEET', 'Timesheet'
        SYSTEM = 'SYSTEM', 'System'

    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=200)
    message = models.TextField()
    category = models.CharField(max_length=20, choices=Category.choices, default=Category.SYSTEM)
    is_read = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} -> {self.recipient.email}"
