from .models import AuditLog


def log_audit(actor, action: str, entity_type: str, entity_id='', details=None, ip_address=None):
    AuditLog.objects.create(
        actor=actor if (actor and getattr(actor, 'is_authenticated', False)) else None,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id),
        details=details or {},
        ip_address=ip_address,
    )
