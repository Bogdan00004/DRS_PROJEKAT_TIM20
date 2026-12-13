from datetime import datetime, timezone

from app.extensions import db

ULOGE = ("PLANINAR", "AUTOR", "ADMIN")
POLOVI = ("MUSKI", "ZENSKI")


def sada():
    return datetime.now(timezone.utc)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    ime = db.Column(db.String(50), nullable=False)
    prezime = db.Column(db.String(50), nullable=False)
    # cuva se uvek kao email.strip().lower()
    email = db.Column(db.String(120), unique=True, index=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    datum_rodjenja = db.Column(db.Date, nullable=False)
    pol = db.Column(db.String(10), nullable=False)
    drzava = db.Column(db.String(60), nullable=False)
    ulica = db.Column(db.String(100), nullable=False)
    broj = db.Column(db.String(10), nullable=False)  # string: "12a", "bb"
    uloga = db.Column(db.String(20), nullable=False, default="PLANINAR", server_default="PLANINAR")
    slika_url = db.Column(db.String(255))
    created_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=sada, server_default=db.func.now()
    )

    __table_args__ = (
        db.CheckConstraint("uloga IN ('PLANINAR','AUTOR','ADMIN')", name="ck_users_uloga"),
        db.CheckConstraint("pol IN ('MUSKI','ZENSKI')", name="ck_users_pol"),
    )

    def __repr__(self):
        return f"<User {self.id} {self.email} {self.uloga}>"
