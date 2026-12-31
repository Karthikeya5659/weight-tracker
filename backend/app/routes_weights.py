from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import WeightEntry
from app.schemas import (
    WeightEntryCreate,
    WeightEntryResponse,
    WeightEntryUpdate,
    WeightSummaryResponse,
)

router = APIRouter(prefix="/weights", tags=["weights"])


def _round_kg(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


@router.post("", response_model=WeightEntryResponse, status_code=status.HTTP_201_CREATED)
def create_weight_entry(payload: WeightEntryCreate, db: Session = Depends(get_db)):
    entry = WeightEntry(
        recorded_date=payload.recorded_date,
        weight_kg=payload.weight_kg,
        note=payload.note,
    )
    db.add(entry)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A weight entry for {payload.recorded_date} already exists. Use PATCH to update it.",
        )
    db.refresh(entry)
    return entry


@router.get("", response_model=list[WeightEntryResponse])
def list_weight_entries(db: Session = Depends(get_db)):
    stmt = select(WeightEntry).order_by(WeightEntry.recorded_date.desc())
    return list(db.scalars(stmt).all())


@router.get("/summary", response_model=WeightSummaryResponse)
def get_weight_summary(db: Session = Depends(get_db)):
    stmt = select(WeightEntry).order_by(WeightEntry.recorded_date.asc())
    entries = list(db.scalars(stmt).all())

    if not entries:
        return WeightSummaryResponse(
            total_entries=0,
            latest_weight_kg=None,
            starting_weight_kg=None,
            total_change_kg=None,
            seven_day_avg_kg=None,
        )

    starting_weight = Decimal(entries[0].weight_kg)
    latest_entry = entries[-1]
    latest_weight = Decimal(latest_entry.weight_kg)
    total_change = _round_kg(latest_weight - starting_weight)

    cutoff_date = latest_entry.recorded_date - timedelta(days=6)
    recent_weights = [
        Decimal(item.weight_kg) for item in entries if item.recorded_date >= cutoff_date
    ]
    seven_day_avg = _round_kg(sum(recent_weights) / Decimal(len(recent_weights)))

    return WeightSummaryResponse(
        total_entries=len(entries),
        latest_weight_kg=_round_kg(latest_weight),
        starting_weight_kg=_round_kg(starting_weight),
        total_change_kg=total_change,
        seven_day_avg_kg=seven_day_avg,
    )


@router.patch("/{entry_id}", response_model=WeightEntryResponse)
def update_weight_entry(
    entry_id: int, payload: WeightEntryUpdate, db: Session = Depends(get_db)
):
    entry = db.get(WeightEntry, entry_id)
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weight entry not found.")

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(entry, field, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Another weight entry already uses that recorded_date.",
        )
    db.refresh(entry)
    return entry


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_weight_entry(entry_id: int, db: Session = Depends(get_db)):
    entry = db.get(WeightEntry, entry_id)
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weight entry not found.")

    db.delete(entry)
    db.commit()
    return None