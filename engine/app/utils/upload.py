"""save_image(file, folder) -> "/uploads/{folder}/{ime}". Issue #7 (Aleksandar).

Ugovor za ostale: dozvoljeno jpg/jpeg/png, najvise 2 MB, ime uuid4().hex,
folderi: avatars, trails, comments, logs. Pri gresci baca ValidationError (400).
"""
