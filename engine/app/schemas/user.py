"""Seme za korisnika. Ista pravila ima i klijent (client/src/utils/validators.js)."""
import re
from datetime import date

from marshmallow import ValidationError, fields, pre_load, validate, validates

from app.models.user import POLOVI
from app.schemas.base import BaseSchema

OBAVEZNO = {
    "required": "Polje je obavezno.",
    "null": "Polje je obavezno.",
    "invalid": "Neispravna vrednost.",
}
NAJSTARIJI_DATUM = date(1900, 1, 1)


def _tekst(maks):
    def proveri(v):
        if not v:
            raise ValidationError("Polje je obavezno.")
        if len(v) > maks:
            raise ValidationError(f"Najviše {maks} znakova.")

    return fields.String(required=True, error_messages=OBAVEZNO, validate=proveri)


def proveri_lozinku(v):
    if len(v) < 8:
        raise ValidationError("Lozinka mora imati bar 8 znakova.")
    if len(v) > 128:
        raise ValidationError("Lozinka može imati najviše 128 znakova.")
    if not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
        raise ValidationError("Lozinka mora imati bar jedno slovo i jednu cifru.")


class ProfilSchema(BaseSchema):
    """Podaci profila: zajednicko za registraciju i izmenu profila (Issue #7)."""

    ime = _tekst(50)
    prezime = _tekst(50)
    email = fields.Email(
        required=True,
        error_messages={**OBAVEZNO, "invalid": "Unesite ispravan email."},
        validate=validate.Length(max=120, error="Najviše 120 znakova."),
    )
    datum_rodjenja = fields.Date(
        required=True, error_messages={**OBAVEZNO, "invalid": "Unesite ispravan datum."}
    )
    pol = fields.String(
        required=True,
        error_messages={**OBAVEZNO, "required": "Izaberite pol.", "null": "Izaberite pol."},
        validate=validate.OneOf(POLOVI, error="Izaberite pol."),
    )
    drzava = _tekst(60)
    ulica = _tekst(100)
    broj = _tekst(10)

    @pre_load
    def ocisti(self, data, **kwargs):
        if not isinstance(data, dict):
            return data  # marshmallow sam vraca gresku za pogresan tip
        data = dict(data)
        for k, v in data.items():
            if isinstance(v, str) and k not in ("password", "stara_lozinka", "nova_lozinka"):
                data[k] = v.strip()
        if isinstance(data.get("email"), str):
            data["email"] = data["email"].lower()
        return data

    @validates("datum_rodjenja")
    def u_proslosti(self, value, **kwargs):
        if value >= date.today():
            raise ValidationError("Datum rođenja mora biti u prošlosti.")
        if value < NAJSTARIJI_DATUM:
            raise ValidationError("Datum rođenja ne može biti pre 1900. godine.")


class RegisterSchema(ProfilSchema):
    password = fields.String(
        required=True, load_only=True, error_messages=OBAVEZNO, validate=proveri_lozinku
    )


class UpdateProfileSchema(ProfilSchema):
    """Izmena profila: ista polja kao registracija, bez password. Lozinka se menja
    samo uz stara_lozinka i nova_lozinka zajedno (proverava ruta)."""

    stara_lozinka = fields.String(load_only=True, error_messages=OBAVEZNO)
    nova_lozinka = fields.String(load_only=True, error_messages=OBAVEZNO, validate=proveri_lozinku)


class LoginSchema(BaseSchema):
    """Prijava: samo obavezna polja. Pravila lozinke se ovde ne proveravaju,
    jer bi odgovor 400 otkrio pravila i ne bi se brojao kao neuspesan pokusaj."""

    email = fields.String(
        required=True,
        error_messages=OBAVEZNO,
        validate=[
            validate.Length(min=1, error="Polje je obavezno."),
            validate.Length(max=120, error="Unesite ispravan email."),
        ],
    )
    password = fields.String(
        required=True,
        load_only=True,
        error_messages=OBAVEZNO,
        validate=validate.Length(min=1, error="Polje je obavezno."),
    )

    @pre_load
    def ocisti(self, data, **kwargs):
        if isinstance(data, dict) and isinstance(data.get("email"), str):
            data = {**data, "email": data["email"].strip().lower()}
        return data


class UserSchema(BaseSchema):
    """Samo za izlaz. Nikad ne sadrzi password_hash."""

    id = fields.Integer()
    ime = fields.String()
    prezime = fields.String()
    email = fields.String()
    datum_rodjenja = fields.Date()
    pol = fields.String()
    drzava = fields.String()
    ulica = fields.String()
    broj = fields.String()
    uloga = fields.String()
    slika_url = fields.String(allow_none=True)
    created_at = fields.DateTime()
