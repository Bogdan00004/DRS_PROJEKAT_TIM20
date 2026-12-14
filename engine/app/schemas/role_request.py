"""Sema zahteva za ulogu autora (Issue #10). Isti oblik vraca POST/GET /users/me/role-request,
salje dogadjaj role_request_new u sobu admins i (Issue #12) GET /admin/role-requests,
approve i reject. RejectSchema je ulaz za odbijanje (Issue #12)."""
from marshmallow import ValidationError, fields, pre_load

from app.schemas.base import BaseSchema


class RoleRequestSchema(BaseSchema):
    """Samo za izlaz."""

    id = fields.Integer()
    user_id = fields.Integer()
    ime = fields.String(attribute="user.ime")
    prezime = fields.String(attribute="user.prezime")
    email = fields.String(attribute="user.email")
    status = fields.String()
    razlog = fields.String(allow_none=True)
    created_at = fields.DateTime()
    decided_at = fields.DateTime(allow_none=True)


RAZLOG_MIN, RAZLOG_MAX = 5, 500
RAZLOG_OBAVEZAN = f"Razlog je obavezan (najmanje {RAZLOG_MIN} znakova)."


def _proveri_razlog(v):
    if len(v) < RAZLOG_MIN:
        raise ValidationError(RAZLOG_OBAVEZAN)
    if len(v) > RAZLOG_MAX:
        raise ValidationError(f"Razlog može imati najviše {RAZLOG_MAX} znakova.")


class RejectSchema(BaseSchema):
    """Ulaz za POST /admin/role-requests/<id>/reject: razlog 5-500 znakova (posle strip)."""

    razlog = fields.String(
        required=True,
        error_messages={"required": RAZLOG_OBAVEZAN, "null": RAZLOG_OBAVEZAN, "invalid": RAZLOG_OBAVEZAN},
        validate=_proveri_razlog,
    )

    @pre_load
    def ocisti(self, data, **kwargs):
        if isinstance(data, dict) and isinstance(data.get("razlog"), str):
            data = {**data, "razlog": data["razlog"].strip()}
        return data
