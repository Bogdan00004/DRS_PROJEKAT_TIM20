from marshmallow import ValidationError, fields, pre_load, validate

from app.models.trail import OZNAKE, TEZINE, TIPOVI_STAZA
from app.schemas.base import BaseSchema
from app.schemas.user import OBAVEZNO, _tekst


class TrailStepInputSchema(BaseSchema):
    opis = _tekst(5000)

    @pre_load
    def ocisti(self, data, **kwargs):
        if isinstance(data, dict) and isinstance(data.get("opis"), str):
            return {**data, "opis": data["opis"].strip()}
        return data


def _ceo_broj():
    return fields.Integer(
        required=True, strict=True, error_messages=OBAVEZNO,
        validate=validate.Range(min=1, max=2147483647, error="Unesite pozitivan ceo broj do 2147483647."),
    )


class TrailInputSchema(BaseSchema):
    naziv = _tekst(200)
    masiv = _tekst(100)
    tip = fields.String(
        required=True, error_messages=OBAVEZNO,
        validate=validate.OneOf(TIPOVI_STAZA, error="Izaberite tip staze."),
    )
    duzina_km = fields.Float(
        required=True, error_messages=OBAVEZNO,
        validate=validate.Range(min=0, min_inclusive=False, error="Dužina mora biti veća od nule."),
    )
    uspon_m = _ceo_broj()
    najvisa_tacka_m = _ceo_broj()
    vrh_lat = fields.Float(
        required=True, error_messages=OBAVEZNO,
        validate=validate.Range(min=-90, max=90, error="Širina mora biti između -90 i 90."),
    )
    vrh_lon = fields.Float(
        required=True, error_messages=OBAVEZNO,
        validate=validate.Range(min=-180, max=180, error="Dužina mora biti između -180 i 180."),
    )
    sezona = _tekst(100)
    doba_dana = _tekst(100)
    trajanje_min = _ceo_broj()
    tezina = fields.String(
        required=True, error_messages=OBAVEZNO,
        validate=validate.OneOf(TEZINE, error="Izaberite težinu staze."),
    )
    velicina_grupe = _ceo_broj()
    oprema = _tekst(10000)
    markirana = fields.Boolean(load_default=False)
    izvor_vode = fields.Boolean(load_default=False)
    planinarski_dom = fields.Boolean(load_default=False)
    pogodno_za_decu = fields.Boolean(load_default=False)
    kucni_ljubimci = fields.Boolean(load_default=False)
    koraci = fields.List(
        fields.Nested(TrailStepInputSchema), required=True, error_messages=OBAVEZNO,
        validate=validate.Length(min=1, max=100, error="Unesite od 1 do 100 deonica."),
    )

    @pre_load
    def ocisti(self, data, **kwargs):
        if not isinstance(data, dict):
            return data
        data = {k: v.strip() if isinstance(v, str) else v for k, v in data.items()}
        for polje in OZNAKE:
            if polje in data and not isinstance(data[polje], bool):
                raise ValidationError({polje: ["Vrednost mora biti true ili false."]})
        for polje in ("duzina_km", "uspon_m", "najvisa_tacka_m", "vrh_lat", "vrh_lon",
                      "trajanje_min", "velicina_grupe"):
            if isinstance(data.get(polje), bool):
                raise ValidationError({polje: ["Unesite broj."]})
        return data


class TrailFilterSchema(BaseSchema):
    page = fields.Integer(load_default=1, validate=validate.Range(min=1, max=2147483647))
    per_page = fields.Integer(load_default=12, validate=validate.Range(min=1, max=100))
    masiv = fields.String(load_default="", validate=validate.Length(max=100))
    tezina = fields.String(load_default="", validate=validate.OneOf(("", *TEZINE)))
    q = fields.String(load_default="", validate=validate.Length(max=100))

    @pre_load
    def ocisti(self, data, **kwargs):
        return {k: v.strip() if isinstance(v, str) else v for k, v in data.items()}


class TrailAuthorSchema(BaseSchema):
    id = fields.Integer()
    ime = fields.String()
    prezime = fields.String()
    slika_url = fields.String(allow_none=True)


class TrailSummarySchema(BaseSchema):
    id = fields.Integer()
    author_id = fields.Integer()
    author = fields.Nested(TrailAuthorSchema)
    naziv = fields.String()
    masiv = fields.String()
    tip = fields.String()
    duzina_km = fields.Float()
    uspon_m = fields.Integer()
    najvisa_tacka_m = fields.Integer()
    trajanje_min = fields.Integer()
    tezina = fields.String()
    slika_url = fields.String(allow_none=True)
    created_at = fields.DateTime()


class TrailStepSchema(BaseSchema):
    id = fields.Integer()
    redni_broj = fields.Integer()
    opis = fields.String()


class TrailSchema(TrailSummarySchema):
    vrh_lat = fields.Float()
    vrh_lon = fields.Float()
    sezona = fields.String()
    doba_dana = fields.String()
    velicina_grupe = fields.Integer()
    oprema = fields.String()
    markirana = fields.Boolean()
    izvor_vode = fields.Boolean()
    planinarski_dom = fields.Boolean()
    pogodno_za_decu = fields.Boolean()
    kucni_ljubimci = fields.Boolean()
    koraci = fields.List(fields.Nested(TrailStepSchema))
