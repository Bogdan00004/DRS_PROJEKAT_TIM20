"""role_required(*uloge): uloga se cita iz baze, ne iz tokena. Issue #8 (Aleksandar).

Ugovor za ostale:
    from app.utils.decorators import role_required

    @role_required("AUTOR")
    def objavi_stazu(): ...
"""
