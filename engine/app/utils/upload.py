"""save_image(file, folder) -> "/uploads/{folder}/{ime}". Issue #7 (Aleksandar).

Ugovor za ostale: dozvoljeno jpg/jpeg/png, najvise 2 MB, ime uuid4().hex,
folderi: avatars, trails, comments, logs. Pri gresci baca ValidationError (400).
delete_image(url) brise sliku sa diska (kad se slika menja ili brise).
"""
import os
import uuid

from flask import current_app
from marshmallow import ValidationError
from PIL import Image, UnidentifiedImageError

DOZVOLJENO = {"jpg", "jpeg", "png"}
FORMATI = {"JPEG", "PNG"}  # stvarni format sadrzaja (Pillow)
MAKS_BAJTOVA = 2 * 1024 * 1024
FOLDERI = {"avatars", "trails", "comments", "logs"}
PREFIKS = "/uploads/"


def _greska(poruka):
    raise ValidationError({"slika": [poruka]})


def save_image(file, folder):
    if folder not in FOLDERI:
        raise ValueError(f"Nepoznat folder za slike: {folder}")
    if not file or not file.filename:
        _greska("Izaberite sliku.")

    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in DOZVOLJENO:
        _greska("Dozvoljene su samo jpg i png slike.")

    file.stream.seek(0, os.SEEK_END)
    velicina = file.stream.tell()
    file.stream.seek(0)
    if velicina == 0:
        _greska("Fajl je prazan.")
    if velicina > MAKS_BAJTOVA:
        _greska("Slika je veća od 2 MB.")

    # ekstenzija nije dovoljna: proverava se i sadrzaj (npr. .exe preimenovan u .png)
    try:
        with Image.open(file.stream) as img:
            format_slike = img.format
            img.verify()
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError):
        _greska("Fajl nije ispravna slika.")
    if format_slike not in FORMATI:
        _greska("Dozvoljene su samo jpg i png slike.")
    file.stream.seek(0)

    # ime je uvek novo (nikad originalno ime fajla), ekstenzija prati stvarni format
    ime = f"{uuid.uuid4().hex}.{'png' if format_slike == 'PNG' else 'jpg'}"
    putanja = os.path.join(current_app.config["UPLOAD_FOLDER"], folder)
    os.makedirs(putanja, exist_ok=True)
    file.save(os.path.join(putanja, ime))
    return f"{PREFIKS}{folder}/{ime}"


def delete_image(url):
    """Brise fajl na koji pokazuje url iz save_image. Nepoznat ili nepostojeci url se preskace."""
    if not url or not url.startswith(PREFIKS):
        return
    koren = os.path.realpath(current_app.config["UPLOAD_FOLDER"])
    putanja = os.path.realpath(os.path.join(koren, url[len(PREFIKS):]))
    # zastita: brise se samo fajl unutar UPLOAD_FOLDER
    if os.path.commonpath([koren, putanja]) != koren:
        return
    if os.path.isfile(putanja):
        try:
            os.remove(putanja)
        except OSError:
            current_app.logger.warning("Slika nije obrisana: %s", putanja)
