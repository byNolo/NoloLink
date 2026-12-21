from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel


class CampaignRef(BaseModel):
    id: int
    name: str
    color: Optional[str] = None


class AnalyticsSummary(BaseModel):
    total_links: int
    active_links: int
    expiring_soon_links: int
    total_clicks: int
    period_clicks: int
    human_clicks: int
    crawler_previews: int
    campaign_count: int


class TopLinkStat(BaseModel):
    id: int
    short_code: str
    title: Optional[str] = None
    original_url: str
    clicks: int
    period_clicks: int
    campaign_id: Optional[int] = None


class AnalyticsOverviewResponse(BaseModel):
    time_range: str
    exclude_crawlers: bool
    scope: Literal["org", "campaign"]
    campaign: Optional[CampaignRef] = None
    summary: AnalyticsSummary
    clicks_over_time: list[dict]
    top_countries: list[dict]
    top_referrers: list[dict]
    device_breakdown: list[dict]
    browser_breakdown: list[dict]
    os_breakdown: list[dict]
    visitor_type_breakdown: list[dict]
    top_links: list[TopLinkStat]


class CampaignAnalyticsItem(BaseModel):
    id: int
    name: str
    color: Optional[str] = None
    owner_id: int
    created_at: datetime
    link_count: int
    active_link_count: int
    total_clicks: int
    period_clicks: int
    human_clicks: int
    crawler_previews: int
