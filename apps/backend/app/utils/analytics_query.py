from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Literal, Optional

from app.utils.analytics import is_crawler_user_agent

TimeRange = Literal["24h", "7d", "30d", "90d", "all"]


def get_time_range_cutoff(time_range: TimeRange) -> Optional[datetime]:
    """Return a naive UTC cutoff datetime for the requested time range."""
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    if time_range == "24h":
        return now - timedelta(hours=24)
    if time_range == "7d":
        return now - timedelta(days=7)
    if time_range == "30d":
        return now - timedelta(days=30)
    if time_range == "90d":
        return now - timedelta(days=90)
    return None


def aggregate_click_events(
    events,
    time_range: TimeRange = "30d",
    exclude_crawlers: bool = False,
) -> dict:
    """Aggregate ClickEvent rows into time-series and categorical breakdowns."""
    human_clicks = 0
    crawler_previews = 0
    active_events = []

    for event in events:
        is_crawler = (
            event.device_type == "crawler"
            or is_crawler_user_agent(event.user_agent or event.browser or "")
        )
        if is_crawler:
            crawler_previews += 1
        else:
            human_clicks += 1

        if exclude_crawlers and is_crawler:
            continue
        active_events.append((event, is_crawler))

    visitor_type_breakdown = []
    if human_clicks > 0:
        visitor_type_breakdown.append({"type": "Human clicks", "count": human_clicks})
    if crawler_previews > 0:
        visitor_type_breakdown.append({"type": "Crawler previews", "count": crawler_previews})

    bucket_counts: Counter = Counter()
    country_counts: Counter = Counter()
    referrer_counts: Counter = Counter()
    device_counts: Counter = Counter()
    browser_counts: Counter = Counter()
    os_counts: Counter = Counter()
    per_link_counts: Counter = Counter()

    for event, is_crawler in active_events:
        if event.timestamp is not None:
            ts = event.timestamp
            if isinstance(ts, str):
                bucket_key = ts[:13] + ":00" if time_range == "24h" else ts[:10]
            else:
                bucket_key = (
                    ts.strftime("%Y-%m-%d %H:00")
                    if time_range == "24h"
                    else ts.strftime("%Y-%m-%d")
                )
            bucket_counts[bucket_key] += 1

        country_counts[event.country_code or "Unknown"] += 1
        referrer_counts[event.referrer or "Direct"] += 1
        device = "crawler" if is_crawler else (event.device_type or "unknown")
        device_counts[device] += 1
        browser_counts[event.browser or "Unknown"] += 1
        os_counts[event.os or "Unknown"] += 1
        per_link_counts[event.link_id] += 1

    clicks_over_time = [
        {"date": key, "count": bucket_counts[key]}
        for key in sorted(bucket_counts.keys())
    ]

    return {
        "total_events": len(events),
        "filtered_clicks": len(active_events),
        "human_clicks": human_clicks,
        "crawler_previews": crawler_previews,
        "clicks_over_time": clicks_over_time,
        "top_countries": [{"country": k, "count": v} for k, v in country_counts.most_common(10)],
        "top_referrers": [{"referrer": k, "count": v} for k, v in referrer_counts.most_common(10)],
        "device_breakdown": [{"device": k, "count": v} for k, v in device_counts.most_common()],
        "browser_breakdown": [{"browser": k, "count": v} for k, v in browser_counts.most_common(10)],
        "os_breakdown": [{"os": k, "count": v} for k, v in os_counts.most_common(10)],
        "visitor_type_breakdown": visitor_type_breakdown,
        "per_link_counts": per_link_counts,
    }
