from marshmallow import fields, pre_load, validate

from app.schemas.base import BaseSchema
from app.schemas.trail import TrailAuthorSchema
from app.schemas.user import OBAVEZNO, _tekst


class PageSchema(BaseSchema):
    page = fields.Integer(load_default=1, validate=validate.Range(min=1, max=2147483647))
    per_page = fields.Integer(load_default=12, validate=validate.Range(min=1, max=100))


class RatingInputSchema(BaseSchema):
    value = fields.Integer(
        required=True, strict=True, error_messages=OBAVEZNO,
        validate=validate.Range(min=1, max=5, error="Ocena mora biti ceo broj od 1 do 5."),
    )


class CommentInputSchema(BaseSchema):
    naslov = _tekst(200)
    tekst = _tekst(10000)

    @pre_load
    def ocisti(self, data, **kwargs):
        if isinstance(data, dict):
            return {k: v.strip() if isinstance(v, str) else v for k, v in data.items()}
        return data


class CommentSchema(BaseSchema):
    id = fields.Integer()
    trail_id = fields.Integer()
    user_id = fields.Integer()
    naslov = fields.String()
    tekst = fields.String()
    slika_url = fields.String(allow_none=True)
    created_at = fields.DateTime()
    user = fields.Nested(TrailAuthorSchema)
