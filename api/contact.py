"""Private mail relay for the Maariteal inquiry form (Vercel Python function)."""
from email.message import EmailMessage
from http.server import BaseHTTPRequestHandler
import hashlib
import json
import os
import re
import smtplib
import ssl
import threading
import time

INBOX = "info@maariteal.com"
HOST = os.getenv("SMTP_HOST", "t1.mail.chabokan.net")
PORT = os.getenv("SMTP_PORT", "465")
ORIGINS = {"https://maariteal.com", "https://www.maariteal.com"}
ORIGINS.update(o.strip() for o in os.getenv("CONTACT_ALLOWED_ORIGINS", "").split(",") if o.strip())
LIMITS = {"name": 80, "email": 160, "projectType": 80, "description": 800, "timeline": 90, "budget": 80}
REQUIRED = {"name", "email", "projectType", "description"}
EMAIL = re.compile(r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$")
_attempts = {}
_lock = threading.Lock()

def configured():
    return (os.getenv("CONTACT_SMTP_ENABLED") == "true" and bool(os.getenv("SMTP_PASSWORD"))
            and PORT in {"465", "587"})

def validate(payload):
    if not isinstance(payload, dict) or set(payload) - (set(LIMITS) | {"website"}):
        raise ValueError("Invalid fields")
    if payload.get("website"):
        raise ValueError("Invalid request")
    data = {}
    for key, limit in LIMITS.items():
        value = payload.get(key, "")
        if not isinstance(value, str) or len(value) > limit:
            raise ValueError("Invalid field")
        value = value.strip()
        if key in REQUIRED and not value:
            raise ValueError("Required field")
        data[key] = value
    if not EMAIL.fullmatch(data["email"]) or any(c in data["email"] for c in "\r\n"):
        raise ValueError("Invalid email")
    if any(c in data["name"] + data["projectType"] for c in "\r\n"):
        raise ValueError("Invalid field")
    return data

def rate_allowed(ip):
    # Best-effort per warm function instance; configure a hosting WAF limit too.
    key = hashlib.sha256(ip.encode()).hexdigest()
    now = time.monotonic()
    with _lock:
        for old_key, (_, expire) in list(_attempts.items()):
            if expire <= now:
                del _attempts[old_key]
        if len(_attempts) >= 10000 and key not in _attempts:
            return False
        count, expire = _attempts.get(key, (0, now + 600))
        if count >= 5:
            return False
        _attempts[key] = (count + 1, expire)
        return True

def send_mail(data):
    message = EmailMessage()
    message["From"] = INBOX
    message["To"] = INBOX
    message["Reply-To"] = data["email"]
    message["Subject"] = "New Maariteal project inquiry"
    names = {"name":"Name", "email":"Email", "projectType":"Project type",
             "description":"Project description", "timeline":"Timeline", "budget":"Budget"}
    message.set_content("\n\n".join(f"{names[k]}: {v}" for k, v in data.items() if v))
    context = ssl.create_default_context()
    if PORT == "465":
        connection = smtplib.SMTP_SSL(HOST, int(PORT), timeout=12, context=context)
    else:
        connection = smtplib.SMTP(HOST, int(PORT), timeout=12)
    try:
        if PORT == "587":
            connection.ehlo()
            connection.starttls(context=context)
            connection.ehlo()
        connection.login(INBOX, os.environ["SMTP_PASSWORD"])
        refused = connection.send_message(message)
        if refused:
            raise smtplib.SMTPRecipientsRefused(refused)
    finally:
        try:
            connection.quit()
        except (OSError, smtplib.SMTPException):
            connection.close()

class handler(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        return  # Do not log request content or personal information.

    def reply(self, status, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        self.reply(200, {"ready": configured()})

    def do_POST(self):
        if self.headers.get("Origin") not in ORIGINS:
            return self.reply(403, {"ok": False})
        if not configured():
            return self.reply(503, {"ok": False})
        if self.headers.get("Content-Type", "").split(";")[0].strip().lower() != "application/json":
            return self.reply(415, {"ok": False})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 8192:
                return self.reply(413, {"ok": False})
            data = validate(json.loads(self.rfile.read(length).decode("utf-8")))
        except (ValueError, UnicodeError):
            return self.reply(400, {"ok": False})
        ip = self.headers.get("x-vercel-forwarded-for", "").split(",")[0].strip() or self.client_address[0]
        if not rate_allowed(ip):
            return self.reply(429, {"ok": False})
        try:
            send_mail(data)
        except (OSError, smtplib.SMTPException):
            return self.reply(502, {"ok": False})
        self.reply(200, {"ok": True})
