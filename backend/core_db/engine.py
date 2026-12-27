from sqlalchemy import create_engine


import os
from dotenv import load_dotenv

from .db_url import normalize_database_url

load_dotenv()

# This is python engine that connects with url of database
 


DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is not set. See backend/.envexample.")

DATABASE_URL = normalize_database_url(DATABASE_URL)

# Hosted Postgres drops idle connections; pre-ping replaces a dead one instead
# of failing the first request that picks it up.
engine = create_engine(DATABASE_URL , echo=False, pool_pre_ping=True)