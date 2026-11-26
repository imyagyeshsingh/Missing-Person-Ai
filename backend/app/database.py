from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

BASE_DIR = Path(__file__).resolve().parent.parent
DB_FILE = BASE_DIR / "missing_person.db"
DATABASE_URL = f"sqlite:///{DB_FILE}"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

Base = declarative_base()


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


def init_db():
    Base.metadata.create_all(bind=engine)
    try:
        with engine.connect() as conn:
            for table in ["missing_person_cases", "cctv_videos", "cctv_analyses"]:
                cursor = conn.exec_driver_sql(f"PRAGMA table_info({table})")
                columns = [row[1] for row in cursor.fetchall()]
                if columns:
                    if "created_by_user_id" not in columns:
                        conn.exec_driver_sql(f"ALTER TABLE {table} ADD COLUMN created_by_user_id VARCHAR(100)")
                    if "created_by_email" not in columns:
                        conn.exec_driver_sql(f"ALTER TABLE {table} ADD COLUMN created_by_email VARCHAR(255)")
                    if "created_by_name" not in columns:
                        conn.exec_driver_sql(f"ALTER TABLE {table} ADD COLUMN created_by_name VARCHAR(255)")
            conn.exec_driver_sql(
                "UPDATE missing_person_cases SET created_by_email = 'imashusingh123@gmail.com', "
                "created_by_name = 'Ashu Singh' WHERE created_by_email IS NULL"
            )
            conn.commit()
    except Exception as e:
        print(f"[DB] Migration notice: {e}")

        