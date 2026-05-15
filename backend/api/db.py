"""SQLite через SQLAlchemy. Инициализация через init_db(path)."""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

Base = declarative_base()

# Заполняются при старте приложения через init_db()
engine = None
SessionLocal = None


def init_db(db_path: str = "app.db"):
    global engine, SessionLocal
    engine = create_engine(
        f"sqlite:///{db_path}",
        connect_args={"check_same_thread": False},
    )
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)


def get_db():
    """FastAPI Depends-зависимость для получения сессии."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
