from marshmallow import EXCLUDE, Schema


class BaseSchema(Schema):
    """Osnova za sve seme: visak polja u zahtevu (npr. "id", "uloga") se ignorise."""

    # telo zahteva nije JSON objekat (npr. lista)
    error_messages = {"type": "Telo zahteva mora biti JSON objekat."}

    class Meta:
        unknown = EXCLUDE
