"""Sema zahteva za ulogu autora (Issue #10). Isti oblik vraca POST/GET /users/me/role-request,
salje dogadjaj role_request_new u sobu admins i (Issue #12) GET /admin/role-requests."""
from marshmallow import fields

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
