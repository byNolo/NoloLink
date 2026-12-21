from pydantic import BaseModel, field_validator
from typing import Optional
from datetime import datetime
from urllib.parse import urlparse


def validate_safe_http_url(v: str) -> str:
    cleaned = v.strip()
    parsed = urlparse(cleaned)
    if parsed.scheme.lower() not in ("http", "https") or not parsed.netloc:
        raise ValueError("URL must use http:// or https:// and include a valid host")
    return cleaned


class LinkBase(BaseModel):
    # Common fields between Create, Update, and Response
    short_code: Optional[str] = None
    title: Optional[str] = None
    tags: Optional[str] = None
    redirect_type: Optional[int] = 302
    campaign_id: Optional[int] = None
    is_active: Optional[bool] = True
    track_activity: Optional[bool] = True
    require_login: Optional[bool] = False
    allowed_emails: Optional[str] = None # JSON string
    expires_at: Optional[datetime] = None
    is_deleted: Optional[bool] = False
    # UTM Parameters
    utm_source: Optional[str] = None
    utm_medium: Optional[str] = None
    utm_campaign: Optional[str] = None
    utm_term: Optional[str] = None
    utm_content: Optional[str] = None

class LinkCreate(LinkBase):
    original_url: str # Required on creation
    password: Optional[str] = None

    @field_validator('original_url')
    @classmethod
    def validate_original_url(cls, v: str) -> str:
        return validate_safe_http_url(v)

    @field_validator('password')
    @classmethod
    def password_max_length(cls, v: Optional[str]) -> Optional[str]:
        if v and len(v.encode('utf-8')) > 72:
            raise ValueError('Password must be 72 bytes or less')
        return v

    @field_validator('short_code')
    @classmethod
    def validate_short_code(cls, v: Optional[str]) -> Optional[str]:
        if v and v.endswith("+"):
             raise ValueError("Short code cannot end with '+'")
        return v

class LinkUpdate(LinkBase):
    original_url: Optional[str] = None # Optional on update
    password: Optional[str] = None # If provided, updates the hash

    @field_validator('original_url')
    @classmethod
    def validate_original_url(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return validate_safe_http_url(v)

    @field_validator('password')
    @classmethod
    def password_max_length(cls, v: Optional[str]) -> Optional[str]:
        if v and len(v.encode('utf-8')) > 72:
            raise ValueError('Password must be 72 bytes or less')
        return v

    @field_validator('short_code')
    @classmethod
    def validate_short_code(cls, v: Optional[str]) -> Optional[str]:
        if v and v.endswith("+"):
             raise ValueError("Short code cannot end with '+'")
        return v

class LinkBulkUpdate(BaseModel):
    link_ids: list[int]
    campaign_id: Optional[int] = None
    is_active: Optional[bool] = None
    tags: Optional[str] = None
    require_login: Optional[bool] = None
    password: Optional[str] = None
    redirect_type: Optional[int] = None
    track_activity: Optional[bool] = None
    expires_at: Optional[datetime] = None
    # UTM Parameters
    utm_source: Optional[str] = None
    utm_medium: Optional[str] = None
    utm_campaign: Optional[str] = None
    utm_term: Optional[str] = None
    utm_content: Optional[str] = None

    @field_validator('password')
    @classmethod
    def password_max_length(cls, v: Optional[str]) -> Optional[str]:
        if v and len(v.encode('utf-8')) > 72:
            raise ValueError('Password must be 72 bytes or less')
        return v
    
class Link(LinkBase):
    id: int
    original_url: str 
    short_code: str
    owner_id: int
    org_id: Optional[int] = None
    clicks: int
    created_at: datetime
    has_password: bool = False
    # We don't return password_hash

    # Analytics Data (Optional, populated in stats endpoint)
    clicks_over_time: Optional[list] = None
    top_countries: Optional[list] = None
    top_referrers: Optional[list] = None
    device_breakdown: Optional[list] = None
    browser_breakdown: Optional[list] = None
    os_breakdown: Optional[list] = None
    visitor_type_breakdown: Optional[list] = None

    class Config:
        from_attributes = True
