"""Zahtev planinara za ulogu autora (Issue #10, Aleksandar).

Korisnik moze imati vise zahteva (nov posle odbijanja), ali najvise jedan NA_CEKANJU:
to cuva i baza (delimicni unique indeks), pa ni dva istovremena zahteva ne prolaze.
"""
from app.extensions import db
from app.models.user import sada

STATUSI = ("NA_CEKANJU", "ODOBREN", "ODBIJEN")


class RoleRequest(db.Model):
    __tablename__ = "role_requests"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    status = db.Column(
        db.String(20), nullable=False, default="NA_CEKANJU", server_default="NA_CEKANJU"
    )
    razlog = db.Column(db.Text)  # razlog odbijanja (Issue #12)
    created_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=sada, server_default=db.func.now()
    )
    decided_at = db.Column(db.DateTime(timezone=True))

    user = db.relationship(
        "User", backref=db.backref("role_requests", passive_deletes=True)
    )

    __table_args__ = (
        db.CheckConstraint(
            "status IN ('NA_CEKANJU','ODOBREN','ODBIJEN')", name="ck_role_requests_status"
        ),
        db.Index(
            "uq_role_requests_na_cekanju",
            "user_id",
            unique=True,
            postgresql_where=db.text("status = 'NA_CEKANJU'"),
        ),
    )

    def __repr__(self):
        return f"<RoleRequest {self.id} user={self.user_id} {self.status}>"
