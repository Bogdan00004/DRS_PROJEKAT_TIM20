from app.extensions import db
from app.models.user import sada

TIPOVI_STAZA = ("KRUZNA", "JEDNOSMERNA", "USPON_NA_VRH", "GREBENSKA", "UZ_REKU")
TEZINE = ("LAKA", "SREDNJA", "ZAHTEVNA")
OZNAKE = ("markirana", "izvor_vode", "planinarski_dom", "pogodno_za_decu", "kucni_ljubimci")


class Trail(db.Model):
    __tablename__ = "trails"

    id = db.Column(db.Integer, primary_key=True)
    author_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    naziv = db.Column(db.String(200), nullable=False)
    masiv = db.Column(db.String(100), nullable=False, index=True)
    tip = db.Column(db.String(30), nullable=False)
    duzina_km = db.Column(db.Float, nullable=False)
    uspon_m = db.Column(db.Integer, nullable=False)
    najvisa_tacka_m = db.Column(db.Integer, nullable=False)
    vrh_lat = db.Column(db.Float, nullable=False)
    vrh_lon = db.Column(db.Float, nullable=False)
    sezona = db.Column(db.String(100), nullable=False)
    doba_dana = db.Column(db.String(100), nullable=False)
    trajanje_min = db.Column(db.Integer, nullable=False)
    tezina = db.Column(db.String(20), nullable=False, index=True)
    velicina_grupe = db.Column(db.Integer, nullable=False)
    oprema = db.Column(db.Text, nullable=False)
    slika_url = db.Column(db.String(255))
    markirana = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())
    izvor_vode = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())
    planinarski_dom = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())
    pogodno_za_decu = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())
    kucni_ljubimci = db.Column(db.Boolean, nullable=False, default=False, server_default=db.false())
    created_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=sada, server_default=db.func.now()
    )

    author = db.relationship("User", backref=db.backref("trails", passive_deletes=True))
    koraci = db.relationship(
        "TrailStep", order_by="TrailStep.redni_broj", cascade="all, delete-orphan",
        passive_deletes=True, back_populates="trail",
    )
    ratings = db.relationship("Rating", cascade="all, delete-orphan", passive_deletes=True)
    favorites = db.relationship("Favorite", cascade="all, delete-orphan", passive_deletes=True)
    comments = db.relationship("Comment", cascade="all, delete-orphan", passive_deletes=True)

    __table_args__ = (
        db.CheckConstraint(
            "tip IN ('KRUZNA','JEDNOSMERNA','USPON_NA_VRH','GREBENSKA','UZ_REKU')",
            name="ck_trails_tip",
        ),
        db.CheckConstraint("tezina IN ('LAKA','SREDNJA','ZAHTEVNA')", name="ck_trails_tezina"),
        db.CheckConstraint("duzina_km > 0", name="ck_trails_duzina"),
        db.CheckConstraint("uspon_m > 0", name="ck_trails_uspon"),
        db.CheckConstraint("najvisa_tacka_m > 0", name="ck_trails_visina"),
        db.CheckConstraint("vrh_lat BETWEEN -90 AND 90", name="ck_trails_lat"),
        db.CheckConstraint("vrh_lon BETWEEN -180 AND 180", name="ck_trails_lon"),
        db.CheckConstraint("trajanje_min > 0", name="ck_trails_trajanje"),
        db.CheckConstraint("velicina_grupe > 0", name="ck_trails_grupa"),
    )


class TrailStep(db.Model):
    __tablename__ = "trail_steps"

    id = db.Column(db.Integer, primary_key=True)
    trail_id = db.Column(
        db.Integer, db.ForeignKey("trails.id", ondelete="CASCADE"), nullable=False, index=True
    )
    redni_broj = db.Column(db.Integer, nullable=False)
    opis = db.Column(db.Text, nullable=False)
    trail = db.relationship("Trail", back_populates="koraci")

    __table_args__ = (
        db.UniqueConstraint("trail_id", "redni_broj", name="uq_trail_steps_redosled"),
        db.CheckConstraint("redni_broj > 0", name="ck_trail_steps_redni_broj"),
    )


class Rating(db.Model):
    __tablename__ = "ratings"

    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    trail_id = db.Column(
        db.Integer, db.ForeignKey("trails.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    ocena = db.Column(db.Integer, nullable=False)
    user = db.relationship("User", backref=db.backref("ratings", passive_deletes=True))

    __table_args__ = (db.CheckConstraint("ocena BETWEEN 1 AND 5", name="ck_ratings_ocena"),)


class Favorite(db.Model):
    __tablename__ = "favorites"

    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    trail_id = db.Column(
        db.Integer, db.ForeignKey("trails.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    user = db.relationship("User", backref=db.backref("favorites", passive_deletes=True))


class Comment(db.Model):
    __tablename__ = "comments"

    id = db.Column(db.Integer, primary_key=True)
    trail_id = db.Column(
        db.Integer, db.ForeignKey("trails.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    naslov = db.Column(db.String(200), nullable=False)
    tekst = db.Column(db.Text, nullable=False)
    slika_url = db.Column(db.String(255))
    created_at = db.Column(
        db.DateTime(timezone=True), nullable=False, default=sada, server_default=db.func.now()
    )
    user = db.relationship("User", backref=db.backref("comments", passive_deletes=True))
