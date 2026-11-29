from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect


def test_alembic_upgrade_head_creates_all_tables(tmp_path: Path) -> None:
    """Running Alembic upgrade head should create all 5 ScamShield tables."""
    db_path = tmp_path / "test_migrations.db"
    alembic_cfg = Config("alembic.ini")
    alembic_cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_path.as_posix()}")

    command.upgrade(alembic_cfg, "head")

    sync_engine = create_engine(f"sqlite:///{db_path.as_posix()}")
    table_names = set(inspect(sync_engine).get_table_names())
    sync_engine.dispose()

    assert {"users", "guardians", "scam_reports", "alerts", "pilot_logs"}.issubset(table_names)
