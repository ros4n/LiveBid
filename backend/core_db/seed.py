from sqlalchemy import insert, select

from .schemas import categories
from .engine import engine


def seed_categories():
    """Insert the default categories if there are none. Returns True if seeded."""
    with engine.connect() as conn:
        if conn.execute(select(categories.c.id).limit(1)).first():
            return False
        items = [
            {"name": "Electronics"},
            {"name": "Home & Garden"},
            {"name": "Fashion"},
            {"name": "Others"},
        ]
        conn.execute(insert(categories), items)
        conn.commit()
        return True
