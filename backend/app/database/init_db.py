"""Explicit database schema initializer for local and container startup."""
from app.database.session import Base, engine
from app.models import entities  # noqa: F401  Registers ORM tables with Base.metadata.


def init_db() -> None:
    Base.metadata.create_all(bind=engine)


if __name__ == "__main__":
    init_db()
    print("FindIt database schema initialized.")
