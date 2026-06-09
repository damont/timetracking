from typing import Optional
from functools import lru_cache
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    mongodb_url: str = "mongodb://localhost:27017"
    mongodb_db_name: str = "timetracking"
    jwt_secret: str = "change-me"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 10080  # 7 days

    # Google OAuth (same Client ID used by backend audience check + frontend button)
    google_client_id: Optional[str] = None

    # Email verification
    email_verification_expire_minutes: int = 60 * 24  # 24 hours

    # Email / SMTP (Gmail — for password reset)
    smtp_email: Optional[str] = None
    smtp_app_password: Optional[str] = None
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    password_reset_expire_minutes: int = 60

    # Frontend base URL (used in email links)
    frontend_base_url: str = "https://localhost:8102"

    @field_validator("frontend_base_url")
    @classmethod
    def _ensure_scheme(cls, v: str) -> str:
        """Auto-prepend https:// if no scheme — Apple Mail won't recognize scheme-less URLs as clickable."""
        if v and not v.startswith(("http://", "https://")):
            return f"https://{v}"
        return v


@lru_cache
def get_settings() -> Settings:
    return Settings()
