"""Shared pytest fixtures for VaniCare backend tests."""

import asyncio
import pytest
from app import database


@pytest.fixture(autouse=True)
def isolated_test_db(tmp_path, monkeypatch):
    """Isolates each test's SQLite database in a temp directory."""
    monkeypatch.setattr(database, "DB_FILE", tmp_path / "test_vanicare.db")
    asyncio.run(database.init_db())
