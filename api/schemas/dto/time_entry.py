import re
from typing import Optional
from pydantic import BaseModel, Field, field_validator

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

# A day has 48 half-hour slots; the last start slot is 23:30 = 1410 minutes.
MAX_START_MINUTES = 23 * 60 + 30
MINUTES_IN_DAY = 24 * 60


def _validate_date_str(v: str) -> str:
    if not DATE_RE.match(v):
        raise ValueError("date must be in YYYY-MM-DD format")
    return v


class TimeEntryCreate(BaseModel):
    date: str
    start_minutes: int = Field(ge=0, le=MAX_START_MINUTES)
    duration_minutes: int = Field(default=30, ge=30)
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("date")
    @classmethod
    def _date_format(cls, v: str) -> str:
        return _validate_date_str(v)

    @field_validator("start_minutes", "duration_minutes")
    @classmethod
    def _multiple_of_30(cls, v: int) -> int:
        if v % 30 != 0:
            raise ValueError("must be a multiple of 30 minutes")
        return v


class TimeEntryUpdate(BaseModel):
    date: Optional[str] = None
    start_minutes: Optional[int] = Field(default=None, ge=0, le=MAX_START_MINUTES)
    duration_minutes: Optional[int] = Field(default=None, ge=30)
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("date")
    @classmethod
    def _date_format(cls, v: Optional[str]) -> Optional[str]:
        return _validate_date_str(v) if v is not None else v

    @field_validator("start_minutes", "duration_minutes")
    @classmethod
    def _multiple_of_30(cls, v: Optional[int]) -> Optional[int]:
        if v is not None and v % 30 != 0:
            raise ValueError("must be a multiple of 30 minutes")
        return v


class TimeEntryResponse(BaseModel):
    id: str
    date: str
    start_minutes: int
    duration_minutes: int
    title: str
    description: Optional[str]
    created_at: str
