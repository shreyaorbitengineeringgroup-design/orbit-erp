import threading
from django.conf import settings
from django.core.mail import EmailMultiAlternatives, get_connection
from django.core.signing import TimestampSigner
from urllib.parse import quote

signer = TimestampSigner(salt='orbit-employee-invite')


def generate_invite_token(employee_id: int) -> str:
    return signer.sign(str(employee_id))


def verify_invite_token(token: str, max_age_seconds: int = 60 * 60 * 24 * 7) -> int:
    raw = signer.unsign(token, max_age=max_age_seconds)
    return int(raw)


def _build_invite_email(employee, initial_password: str | None = None):
    token = generate_invite_token(employee.id)
    frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5173').rstrip('/')
    invite_url = f"{frontend_url}/accept-invite?token={quote(token)}"

    password_line = (
        f"Temporary Password: {initial_password}\n"
        if initial_password
        else "You can set your own password when you accept the invite below.\n"
    )

    text_body = (
        f"Hello {employee.full_name},\n\n"
        f"You have been invited to join the Workforce PBVP & Timesheet portal.\n\n"
        f"Employee ID: {employee.employee_id}\n"
        f"Work Email: {employee.email}\n"
        f"{password_line}\n"
        f"Accept your invite & activate your account:\n{invite_url}\n\n"
        f"Regards,\nTeam Administration"
    )

    html_pw = (
        f"<p style='margin:6px 0'><strong>Temporary Password:</strong> <code>{initial_password}</code></p>"
        if initial_password
        else "<p style='margin:6px 0;color:#475569'>You will set your own password after clicking Accept Invite.</p>"
    )

    html_body = f"""
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#faf8ff;border:1px solid #ede9fe;border-radius:16px;">
      <h2 style="color:#4c1d95;margin-top:0;">Welcome, {employee.full_name}</h2>
      <p style="color:#334155;font-size:14px;">Your employee profile has been created. Please accept your invite to access your workspace and complete your profile.</p>
      <div style="background:#ffffff;padding:14px;border-radius:12px;border:1px solid #e9d5ff;margin:16px 0;font-size:13px;color:#1e293b;">
        <p style="margin:6px 0"><strong>Employee ID:</strong> {employee.employee_id}</p>
        <p style="margin:6px 0"><strong>Work Email:</strong> {employee.email}</p>
        {html_pw}
      </div>
      <a href="{invite_url}" style="display:inline-block;background:#6d28d9;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:600;font-size:13px;">
        Accept Invite
      </a>
      <p style="margin-top:16px;font-size:11px;color:#64748b;">Or copy this link: {invite_url}</p>
    </div>
    """

    msg = EmailMultiAlternatives(
        subject='You are invited to activate your Employee Account',
        body=text_body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[employee.email],
    )
    msg.attach_alternative(html_body, 'text/html')
    return msg, invite_url


def send_employee_invite_email(employee, initial_password: str | None = None):
    msg, invite_url = _build_invite_email(employee, initial_password)
    if not getattr(settings, 'EMAIL_HOST_PASSWORD', ''):
        return False, invite_url, 'EMAIL_HOST_PASSWORD not configured in .env'
    try:
        msg.send(fail_silently=False)
        return True, invite_url, None
    except Exception as exc:
        return False, invite_url, str(exc)


def send_bulk_invites_async(invite_pairs: list[tuple]):
    """Send bulk invite emails in a background thread over one SMTP connection."""
    if not getattr(settings, 'EMAIL_HOST_PASSWORD', '') or not invite_pairs:
        return

    def _worker():
        try:
            connection = get_connection(fail_silently=True)
            connection.open()
            messages = []
            for emp, pw in invite_pairs:
                if emp.email.lower().endswith('@example.com'):
                    continue
                msg, _ = _build_invite_email(emp, pw)
                msg.connection = connection
                messages.append(msg)
            if messages:
                connection.send_messages(messages)
            connection.close()
        except Exception:
            pass

    threading.Thread(target=_worker, daemon=True).start()
