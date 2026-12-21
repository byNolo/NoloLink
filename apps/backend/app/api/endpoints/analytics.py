from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api import deps
from app.api.deps import OrgContext
from app.db.session import get_db
from app.models.analytics import ClickEvent
from app.models.campaign import Campaign
from app.models.link import Link
from app.models.user import User
from app.schemas.analytics import (
    AnalyticsOverviewResponse,
    AnalyticsSummary,
    CampaignAnalyticsItem,
    CampaignRef,
    TopLinkStat,
)
from app.utils.analytics_query import TimeRange, aggregate_click_events, get_time_range_cutoff

router = APIRouter()


def _can_show_all(current_user: User, org_ctx: OrgContext) -> bool:
    return (
        org_ctx.role in ("owner", "admin")
        or current_user.is_superuser
        or not org_ctx.org.is_link_privacy_enabled
    )


@router.get("/overview", response_model=AnalyticsOverviewResponse)
def get_analytics_overview(
    time_range: TimeRange = "30d",
    exclude_crawlers: bool = False,
    campaign_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    org_ctx: OrgContext = Depends(deps.get_current_org),
):
    show_all = _can_show_all(current_user, org_ctx)
    campaign_ref = None
    scope = "org"

    if campaign_id is not None:
        campaign = (
            db.query(Campaign)
            .filter(Campaign.id == campaign_id, Campaign.org_id == org_ctx.org.id)
            .first()
        )
        if not campaign:
            raise HTTPException(status_code=404, detail="Campaign not found")
        if not show_all and campaign.owner_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized to view this campaign")
        campaign_ref = CampaignRef(id=campaign.id, name=campaign.name, color=campaign.color)
        scope = "campaign"

    links_query = db.query(Link).filter(
        Link.org_id == org_ctx.org.id,
        Link.is_deleted == False,
    )
    if not show_all:
        links_query = links_query.filter(Link.owner_id == current_user.id)
    if campaign_id is not None:
        links_query = links_query.filter(Link.campaign_id == campaign_id)
    links = links_query.all()

    campaigns_query = db.query(Campaign).filter(Campaign.org_id == org_ctx.org.id)
    if not show_all:
        campaigns_query = campaigns_query.filter(Campaign.owner_id == current_user.id)
    campaign_count = campaigns_query.count()

    link_ids = [link.id for link in links]
    cutoff = get_time_range_cutoff(time_range)
    if link_ids:
        events_query = db.query(ClickEvent).filter(ClickEvent.link_id.in_(link_ids))
        if cutoff is not None:
            events_query = events_query.filter(ClickEvent.timestamp >= cutoff)
        events = events_query.all()
    else:
        events = []

    agg = aggregate_click_events(
        events,
        time_range=time_range,
        exclude_crawlers=exclude_crawlers,
    )

    now = datetime.now(timezone.utc).replace(tzinfo=None)
    soon = now + timedelta(days=7)
    expiring_soon_links = 0
    active_links = 0
    total_clicks = 0
    for link in links:
        total_clicks += link.clicks or 0
        if link.is_active:
            active_links += 1
            if link.expires_at is not None:
                exp = link.expires_at.replace(tzinfo=None)
                if now <= exp <= soon:
                    expiring_soon_links += 1

    per_link_counts = agg["per_link_counts"]
    top_links_sorted = sorted(
        links,
        key=lambda l: (per_link_counts.get(l.id, 0), l.clicks or 0),
        reverse=True,
    )[:10]

    top_links = [
        TopLinkStat(
            id=l.id,
            short_code=l.short_code,
            title=l.title,
            original_url=l.original_url,
            clicks=l.clicks or 0,
            period_clicks=per_link_counts.get(l.id, 0),
            campaign_id=l.campaign_id,
        )
        for l in top_links_sorted
    ]

    summary = AnalyticsSummary(
        total_links=len(links),
        active_links=active_links,
        expiring_soon_links=expiring_soon_links,
        total_clicks=total_clicks,
        period_clicks=agg["filtered_clicks"],
        human_clicks=agg["human_clicks"],
        crawler_previews=agg["crawler_previews"],
        campaign_count=campaign_count,
    )

    return AnalyticsOverviewResponse(
        time_range=time_range,
        exclude_crawlers=exclude_crawlers,
        scope=scope,
        campaign=campaign_ref,
        summary=summary,
        clicks_over_time=agg["clicks_over_time"],
        top_countries=agg["top_countries"],
        top_referrers=agg["top_referrers"],
        device_breakdown=agg["device_breakdown"],
        browser_breakdown=agg["browser_breakdown"],
        os_breakdown=agg["os_breakdown"],
        visitor_type_breakdown=agg["visitor_type_breakdown"],
        top_links=top_links,
    )


@router.get("/campaigns", response_model=List[CampaignAnalyticsItem])
def get_campaign_analytics(
    time_range: TimeRange = "30d",
    exclude_crawlers: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    org_ctx: OrgContext = Depends(deps.get_current_org),
):
    show_all = _can_show_all(current_user, org_ctx)
    campaigns_query = db.query(Campaign).filter(Campaign.org_id == org_ctx.org.id)
    if not show_all:
        campaigns_query = campaigns_query.filter(Campaign.owner_id == current_user.id)
    campaigns = campaigns_query.all()

    if not campaigns:
        return []

    campaign_ids = [c.id for c in campaigns]
    links_query = db.query(Link).filter(
        Link.org_id == org_ctx.org.id,
        Link.is_deleted == False,
        Link.campaign_id.in_(campaign_ids),
    )
    if not show_all:
        links_query = links_query.filter(Link.owner_id == current_user.id)
    links = links_query.all()

    links_by_campaign: dict[int, list[Link]] = {cid: [] for cid in campaign_ids}
    link_ids: list[int] = []
    for link in links:
        if link.campaign_id in links_by_campaign:
            links_by_campaign[link.campaign_id].append(link)
            link_ids.append(link.id)

    cutoff = get_time_range_cutoff(time_range)
    if link_ids:
        events_query = db.query(ClickEvent).filter(ClickEvent.link_id.in_(link_ids))
        if cutoff is not None:
            events_query = events_query.filter(ClickEvent.timestamp >= cutoff)
        events = events_query.all()
    else:
        events = []

    events_by_link: dict[int, list[ClickEvent]] = {}
    for event in events:
        events_by_link.setdefault(event.link_id, []).append(event)

    items: list[CampaignAnalyticsItem] = []
    for campaign in campaigns:
        c_links = links_by_campaign.get(campaign.id, [])
        c_events: list[ClickEvent] = []
        for link in c_links:
            c_events.extend(events_by_link.get(link.id, []))

        agg = aggregate_click_events(
            c_events,
            time_range=time_range,
            exclude_crawlers=exclude_crawlers,
        )
        items.append(
            CampaignAnalyticsItem(
                id=campaign.id,
                name=campaign.name,
                color=campaign.color,
                owner_id=campaign.owner_id,
                created_at=campaign.created_at,
                link_count=len(c_links),
                active_link_count=sum(1 for l in c_links if l.is_active),
                total_clicks=sum((l.clicks or 0) for l in c_links),
                period_clicks=agg["filtered_clicks"],
                human_clicks=agg["human_clicks"],
                crawler_previews=agg["crawler_previews"],
            )
        )

    items.sort(key=lambda item: (-item.period_clicks, -item.total_clicks, item.name.lower()))
    return items
