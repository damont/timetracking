import logging
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query

from api.schemas.orm.time_entry import TimeEntry
from api.schemas.dto.time_entry import (
    TimeEntryCreate, TimeEntryUpdate, TimeEntryResponse, MINUTES_IN_DAY,
)
from api.utils.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()


def time_entry_to_response(entry: TimeEntry) -> TimeEntryResponse:
    return TimeEntryResponse(
        id=str(entry.id),
        date=entry.date,
        start_minutes=entry.start_minutes,
        duration_minutes=entry.duration_minutes,
        title=entry.title,
        description=entry.description,
        created_at=entry.created_at.isoformat(),
    )


def _ensure_within_day(start_minutes: int, duration_minutes: int) -> None:
    if start_minutes + duration_minutes > MINUTES_IN_DAY:
        raise HTTPException(
            status_code=422,
            detail="Entry would extend past midnight; shorten the duration or move the start time.",
        )


@router.get("/", response_model=list[TimeEntryResponse])
async def list_time_entries(
    user=Depends(get_current_user),
    start: str | None = Query(None, description="Inclusive start date YYYY-MM-DD"),
    end: str | None = Query(None, description="Inclusive end date YYYY-MM-DD"),
):
    """List the current user's entries, optionally within an inclusive [start, end] date range.

    Dates are ISO 'YYYY-MM-DD' strings, which sort lexicographically the same as chronologically,
    so range filtering works with plain string comparisons. Used for both the weekly view and history.
    """
    query = TimeEntry.find(TimeEntry.user_id == str(user.id))
    if start is not None:
        query = query.find(TimeEntry.date >= start)
    if end is not None:
        query = query.find(TimeEntry.date <= end)
    entries = await query.sort("+date", "+start_minutes").to_list()
    return [time_entry_to_response(e) for e in entries]


@router.post("/", response_model=TimeEntryResponse, status_code=201)
async def create_time_entry(data: TimeEntryCreate, user=Depends(get_current_user)):
    _ensure_within_day(data.start_minutes, data.duration_minutes)
    entry = TimeEntry(
        user_id=str(user.id),
        date=data.date,
        start_minutes=data.start_minutes,
        duration_minutes=data.duration_minutes,
        title=data.title,
        description=data.description,
    )
    await entry.insert()
    logger.info("Time entry %s created by user %s", entry.id, user.id)
    return time_entry_to_response(entry)


@router.get("/{entry_id}", response_model=TimeEntryResponse)
async def get_time_entry(entry_id: str, user=Depends(get_current_user)):
    entry = await TimeEntry.get(entry_id)
    if not entry or entry.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Not found")
    return time_entry_to_response(entry)


@router.put("/{entry_id}", response_model=TimeEntryResponse)
async def update_time_entry(entry_id: str, data: TimeEntryUpdate, user=Depends(get_current_user)):
    entry = await TimeEntry.get(entry_id)
    if not entry or entry.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Not found")
    update_data = data.model_dump(exclude_unset=True)
    if update_data:
        new_start = update_data.get("start_minutes", entry.start_minutes)
        new_duration = update_data.get("duration_minutes", entry.duration_minutes)
        _ensure_within_day(new_start, new_duration)
        update_data["updated_at"] = datetime.now(timezone.utc)
        await entry.set(update_data)
    logger.info("Time entry %s updated by user %s", entry.id, user.id)
    return time_entry_to_response(entry)


@router.delete("/{entry_id}", status_code=204)
async def delete_time_entry(entry_id: str, user=Depends(get_current_user)):
    entry = await TimeEntry.get(entry_id)
    if not entry or entry.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Not found")
    await entry.delete()
    logger.info("Time entry %s deleted by user %s", entry_id, user.id)
