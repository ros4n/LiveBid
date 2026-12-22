from sqlalchemy import create_engine


import os
from dotenv import load_dotenv

load_dotenv()

# This is python engine that connects with url of database
 


DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is not set. See backend/.envexample.")

# SQLAlchemy only accepts the postgresql:// spelling; some hosts hand out postgres://
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

# Hosted Postgres drops idle connections; pre-ping replaces a dead one instead
# of failing the first request that picks it up.
engine = create_engine(DATABASE_URL , echo=False, pool_pre_ping=True)