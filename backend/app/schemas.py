from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class WeightEntryCreate(BaseModel):
    recorded_date: date
    weight_kg: Decimal = Field(..., gt=0, lt=500, decimal_places=2)
    note: str | None = Field(default=None, max_length=500)


class WeightEntryUpdate(BaseModel):
    recorded_date: date | None = None
    weight_kg: Decimal | None = Field(default=None, gt=0, lt=500, decimal_places=2)
    note: str | None = Field(default=None, max_length=500)


class WeightEntryResponse(BaseModel):
    id: int
    recorded_date: date
    weight_kg: Decimal
    note: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class WeightSummaryResponse(BaseModel):
    total_entries: int
    latest_weight_kg: Decimal | None
    starting_weight_kg: Decimal | None
    total_change_kg: Decimal | None
    seven_day_avg_kg: Decimal | None