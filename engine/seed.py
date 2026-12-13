"""Zajednicka skripta za testne podatke (spaja Mladen).

Pokretanje: python seed.py
seed_users() (admin i testni nalozi): Issue #13 (Aleksandar).
"""
from app import create_app


def main():
    app = create_app(za_worker=True)
    with app.app_context():
        pass  # seed_users(), seed_trails(), ... dodaju se ovde


if __name__ == "__main__":
    main()
