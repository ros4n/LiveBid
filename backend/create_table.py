# Idempotent table initializer for SQLAlchemy metadata.
# Creates only missing tables and seeds categories only when there are none.

import sys

from sqlalchemy import inspect

from core_db.engine import engine
from core_db.schemas import metadata
from core_db.seed import seed_categories


def _managed_table_names():
    return {table.name for table in metadata.sorted_tables}


print("Connecting to PostgreSQL and creating tables...")
try:
    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())
    managed_tables = _managed_table_names()

    missing_tables = managed_tables - existing_tables

    if not missing_tables:
        print("All tables already exist. Skipping creation.")
    else:
        metadata.create_all(engine, checkfirst=True)
        print(f"Created missing tables: {', '.join(sorted(missing_tables))}")

    if seed_categories():
        print("Initial category seed completed.")

except Exception as e:
    # Fail the deploy instead of starting a server whose every query would 500.
    print(f"Error: {e}", file=sys.stderr)
    sys.exit(1)
    