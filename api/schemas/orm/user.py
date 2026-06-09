from datetime import datetime, timezone
from typing import Optional

import pymongo
from beanie import Document, Indexed
from pydantic import Field


class User(Document):
    email: Indexed(str, unique=True)
    display_name: str
    # Optional for Google-only accounts (no password set).
    hashed_password: Optional[str] = None
    # Unique only among users who actually have a Google account. Declared in
    # Settings.indexes as a PARTIAL index (not sparse): Beanie writes google_sub
    # as an explicit `null`, and sparse only skips absent fields, so a sparse
    # unique index would collide on the second null. A partial index keyed on
    # string values sidesteps that.
    google_sub: Optional[str] = None
    # Defaults True so users created directly (and existing rows) are grandfathered
    # as verified; the /register endpoint explicitly sets False for new signups.
    email_verified: bool = True
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "users"
        indexes = [
            pymongo.IndexModel(
                [("google_sub", pymongo.ASCENDING)],
                unique=True,
                partialFilterExpression={"google_sub": {"$type": "string"}},
                name="google_sub_unique_string",
            ),
        ]
