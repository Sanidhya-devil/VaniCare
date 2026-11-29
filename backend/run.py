"""
VaniCare Backend Entrypoint.
Starts the Uvicorn ASGI server on port 8000.
"""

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
