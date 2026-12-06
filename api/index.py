import sys
import traceback
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

try:
    from app.main import app  # noqa: E402, F401
except Exception as exc:
    from fastapi import FastAPI
    from fastapi.responses import JSONResponse

    err_type = type(exc).__name__
    err_msg = str(exc)
    print(f"[api/index.py] Startup import error: {err_type}: {err_msg}", flush=True)
    traceback.print_exc()

    app = FastAPI()

    @app.api_route("/{full_path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
    def startup_error(full_path: str):
        return JSONResponse(
            status_code=500,
            content={"detail": f"Backend startup failed: {err_type}: {err_msg}"}
        )
