from datetime import datetime, timezone
from typing import Optional
from beanie import Document, Indexed
from pydantic import Field


class TimeEntry(Document):
    user_id: Indexed(str)
    date: Indexed(str)  # ISO calendar date "YYYY-MM-DD" (the day the time was spent)
    start_minutes: int  # minutes from midnight, multiple of 30 (e.g. 9:00 = 540)
    duration_minutes: int = 30  # multiple of 30
    title: str
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "time_entries"
