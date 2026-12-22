"""Svi modeli se uvoze ovde, da ih Flask-Migrate vidi.

Model User (tabela "users", jer je "user" rezervisana rec u PostgreSQL-u): Issue #3.
RoleRequest: Issue #10. Ostali clanovi tima dodaju svoje uvoze ispod.
FK ka korisniku: db.ForeignKey("users.id", ondelete="CASCADE").
"""
from app.models.user import User  # noqa: F401
from app.models.role_request import RoleRequest  # noqa: F401
from app.models.trail import Comment, Favorite, Rating, Trail, TrailStep  # noqa: F401
