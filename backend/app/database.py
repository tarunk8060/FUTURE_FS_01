import os
import ssl
from urllib.parse import urlparse, parse_qsl, urlencode, urlunparse
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from app.config import settings

def _normalize_db_url(raw_url: str) -> str:
    """Normalize PostgreSQL scheme and strip non-libpq query params (e.g. supa, pgbouncer)."""
    url = raw_url.strip()
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql://", 1)
    elif url.startswith("postgresql+asyncpg://"):
        url = url.replace("postgresql+asyncpg://", "postgresql://", 1)

    if url.startswith("postgresql://"):
        parsed = urlparse(url)
        allowed_params = {"sslmode", "sslrootcert", "connect_timeout", "application_name"}
        filtered_q = [(k, v) for k, v in parse_qsl(parsed.query) if k.lower() in allowed_params]
        url = urlunparse(parsed._replace(query=urlencode(filtered_q)))
    return url

def _use_pg8000() -> bool:
    if os.environ.get("VERCEL"):
        try:
            import pg8000  # noqa: F401
            return True
        except ImportError:
            pass
    try:
        import psycopg2  # noqa: F401
        return False
    except ImportError:
        return True

db_url = _normalize_db_url(settings.DATABASE_URL)

connect_args = {}
if "sqlite" in db_url:
    connect_args = {"check_same_thread": False}
elif db_url.startswith("postgresql://") and _use_pg8000():
    parsed = urlparse(db_url)
    query_dict = dict(parse_qsl(parsed.query))
    sslmode = query_dict.get("sslmode", "require").lower()
    db_url = urlunparse(parsed._replace(scheme="postgresql+pg8000", query=""))
    if sslmode != "disable":
        ssl_ctx = ssl.create_default_context()
        ssl_ctx.check_hostname = False
        ssl_ctx.verify_mode = ssl.CERT_NONE
        connect_args = {"ssl_context": ssl_ctx}

engine = create_engine(
    db_url,
    connect_args=connect_args,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()

def get_db():
    """FastAPI dependency that provides a clean DB session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
