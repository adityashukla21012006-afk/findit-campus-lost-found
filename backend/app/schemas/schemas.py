"""Pydantic request and response schemas for the FindIt API."""
from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

ItemCategory = Literal[
    "Electronics",
    "Bags & Accessories",
    "Bottles & Containers",
    "Keys & ID Cards",
    "Books & Stationery",
    "Other",
]


def _require_non_blank(value: str, label: str) -> str:
    stripped = value.strip()
    if not stripped:
        raise ValueError(f"{label} cannot be blank")
    return stripped


class RegisterRequest(BaseModel):
    display_name: str = Field(min_length=1, max_length=100)
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("display_name")
    @classmethod
    def validate_display_name(cls, value: str) -> str:
        return _require_non_blank(value, "Display name")


class LoginRequest(BaseModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    display_name: str
    role: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ItemIn(BaseModel):
    name: str = Field(min_length=3, max_length=100)
    category: ItemCategory
    description: str = Field(min_length=10, max_length=2000)
    location: str = Field(min_length=2, max_length=100)
    event_date: date
    kind: Literal["lost", "found"]
    contact: str = Field(min_length=3, max_length=255)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        stripped = _require_non_blank(value, "Item name")
        if len(stripped) < 3:
            raise ValueError("Item name must be at least 3 characters")
        return stripped

    @field_validator("location")
    @classmethod
    def validate_location(cls, value: str) -> str:
        stripped = _require_non_blank(value, "Location")
        if len(stripped) < 2:
            raise ValueError("Location must be at least 2 characters")
        return stripped

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str) -> str:
        stripped = _require_non_blank(value, "Description")
        if len(stripped) < 10:
            raise ValueError("Description must be at least 10 characters")
        return stripped

    @field_validator("contact")
    @classmethod
    def validate_contact(cls, value: str) -> str:
        stripped = _require_non_blank(value, "Contact")
        if len(stripped) < 3:
            raise ValueError("Contact must be at least 3 characters")
        return stripped

    @field_validator("event_date")
    @classmethod
    def validate_event_date(cls, value: date) -> date:
        if value > date.today():
            raise ValueError("Date cannot be in the future")
        return value


class ItemOut(BaseModel):
    """Public item representation. Intentionally excludes private contact details."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    owner_id: int
    name: str
    category: str
    description: str
    location: str
    event_date: date
    kind: str
    status: str
    created_at: datetime
    updated_at: datetime


class MatchOut(BaseModel):
    item: ItemOut
    score: int
    reasons: list[str]
    label: str


class ClaimIn(BaseModel):
    item_id: int
    identifying_details: str = Field(min_length=20, max_length=2000)

    @field_validator("identifying_details")
    @classmethod
    def validate_details(cls, value: str) -> str:
        stripped = _require_non_blank(value, "Identifying details")
        if len(stripped) < 20:
            raise ValueError("Identifying details must be at least 20 characters")
        return stripped


class ClaimReviewRequest(BaseModel):
    status: Literal["approved", "rejected", "returned"]
    review_note: str = Field(default="", max_length=1000)


class ClaimOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    item_id: int
    claimant_id: int
    identifying_details: str
    status: str
    review_note: str


class DashboardStats(BaseModel):
    lost: int
    found: int
    returned: int
    pending_claims: int
