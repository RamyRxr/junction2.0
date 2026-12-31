import logging

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from .config import settings
from .database import Database
from .routers import alerts, auth, farms, ponds, readings

logger = logging.getLogger(__name__)

app = FastAPI(title="Aqua Farm API", description="Water quality monitoring for fish farms")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

for module in (auth, farms, ponds, readings, alerts):
    app.include_router(module.router, prefix="/api/v1")


@app.exception_handler(RequestValidationError)
def invalid_request(_request: Request, error: RequestValidationError) -> JSONResponse:
    """Leaves out the received input: it may be a password, or impossible to encode (NaN)."""
    details = [{key: item[key] for key in ("type", "loc", "msg")} for item in error.errors()]
    return JSONResponse({"detail": details}, status.HTTP_422_UNPROCESSABLE_CONTENT)


@app.get("/health", tags=["health"])
def health(db: Database) -> dict[str, str]:
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError as error:
        logger.exception("Health check failed")
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "Database unavailable"
        ) from error
    return {"status": "healthy"}
