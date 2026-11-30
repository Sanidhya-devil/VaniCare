"""
VaniCare Backend Entrypoint.
Starts the Uvicorn ASGI server on port 8000.
"""

from pathlib import Path
from dotenv import load_dotenv

# Search and load .env if present (app starts and works 100% without it)
for env_path in [
    Path(__file__).resolve().parent / ".env",
    Path(__file__).resolve().parent.parent / ".env",
    Path.cwd() / ".env"
]:
    if env_path.exists() and env_path.is_file():
        load_dotenv(dotenv_path=env_path, override=True)

import uvicorn

if __name__ == "__main__":
    print("=" * 60)
    print("Starting VaniCare OPD Clinical Voice Intake Backend...")
    print("REST API:    http://localhost:8000")
    print("Swagger UI:  http://localhost:8000/docs")
    print("WebSocket:   ws://localhost:8000/ws/{session_id}")
    print("Healthcheck: http://localhost:8000/health")
    print("=" * 60)
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
