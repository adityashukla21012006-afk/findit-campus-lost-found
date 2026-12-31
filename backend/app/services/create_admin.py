"""Explicit CLI command to create a local administrator account."""
import getpass

from sqlalchemy import select

from app.core.security import hash_password
from app.database.session import SessionLocal
from app.models.entities import User


def create_admin() -> None:
    email = input("Administrator email: ").strip().lower()
    if not email or "@" not in email:
        raise SystemExit("Enter a valid email address.")

    password = getpass.getpass("New password (at least 12 characters): ")
    if len(password) < 12:
        raise SystemExit("Use at least 12 characters.")

    with SessionLocal() as session:
        existing = session.scalar(select(User).where(User.email == email))
        if existing:
            raise SystemExit(
                "Account already exists. Refusing to change its role automatically."
            )
        admin_user = User(
            email=email,
            display_name="Campus administrator",
            role="admin",
            password_hash=hash_password(password),
        )
        session.add(admin_user)
        session.commit()

    print("Local administrator created.")


if __name__ == "__main__":
    create_admin()
