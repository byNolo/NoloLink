from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator, model_validator


def _clean_optional_utm(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


class UtmPresetBase(BaseModel):
    name: str
    utm_source: Optional[str] = None
    utm_medium: Optional[str] = None
    utm_campaign: Optional[str] = None
    utm_term: Optional[str] = None
    utm_content: Optional[str] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Preset name is required")
        return cleaned

    @field_validator("utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", mode="before")
    @classmethod
    def clean_utm_fields(cls, v: Optional[str]) -> Optional[str]:
        return _clean_optional_utm(v)


class UtmPresetCreate(UtmPresetBase):
    @model_validator(mode="after")
    def require_at_least_one_utm(self):
        if not any([
            self.utm_source,
            self.utm_medium,
            self.utm_campaign,
            self.utm_term,
            self.utm_content,
        ]):
            raise ValueError("At least one UTM parameter is required")
        return self


class UtmPresetUpdate(BaseModel):
    name: Optional[str] = None
    utm_source: Optional[str] = None
    utm_medium: Optional[str] = None
    utm_campaign: Optional[str] = None
    utm_term: Optional[str] = None
    utm_content: Optional[str] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Preset name is required")
        return cleaned

    @field_validator("utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", mode="before")
    @classmethod
    def clean_utm_fields(cls, v: Optional[str]) -> Optional[str]:
        return _clean_optional_utm(v)


class UtmPreset(UtmPresetBase):
    id: int
    org_id: int
    created_by: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
