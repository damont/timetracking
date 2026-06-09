import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from beanie import init_beanie

from api.config import get_settings
from api.schemas.orm.user import User
from api.schemas.orm.password_reset import PasswordResetToken
from api.schemas.orm.email_verification import EmailVerificationToken
from api.schemas.orm.time_entry import TimeEntry
from api.routes import auth, time_entries

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    # tz_aware=True so datetimes read back from Mongo are timezone-aware UTC,
    # matching the aware datetimes we store — otherwise expiry comparisons raise
    # "can't compare offset-naive and offset-aware datetimes".
    client = AsyncIOMotorClient(settings.mongodb_url, tz_aware=True)
    await init_beanie(
        database=client[settings.mongodb_db_name],
        document_models=[User, PasswordResetToken, EmailVerificationToken, TimeEntry],  # Add all Beanie documents here as they're created
    )
    logger.info("Connected to MongoDB database: %s", settings.mongodb_db_name)
    yield
    client.close()
    logger.info("Disconnected from MongoDB")


app = FastAPI(
    lifespan=lifespan,
    title="Time Tracking API",
    description="Time Tracking API — used by the frontend and AI agents",
    version="0.1.0",
    docs_url="/api/agent",            # Swagger UI for agents
    openapi_url="/api/openapi.json",  # Machine-readable schema
    redoc_url=None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(time_entries.router, prefix="/api/time-entries", tags=["time-entries"])


@app.get("/api/health")
async def health_check():
    return {"status": "ok"}


@app.get("/api/schema")
async def get_schema():
    """Return the OpenAPI schema directly (convenience for agents using GET/fetch)."""
    return app.openapi()
