from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session
from typing import List, Literal, Optional

from app.db.session import get_db
from app.crud import link as crud_link
from app.crud import audit as crud_audit
from app.schemas import link as link_schema
from app.api import deps
from app.api.deps import OrgContext
from app.models.campaign import Campaign
from app.models.user import User
from app.utils.analytics_query import TimeRange, aggregate_click_events, get_time_range_cutoff

router = APIRouter()


def _validate_campaign_in_org(db: Session, campaign_id: Optional[int], org_id: int) -> None:
    if campaign_id is None or campaign_id == -1:
        return
    campaign = db.query(Campaign).filter(
        Campaign.id == campaign_id,
        Campaign.org_id == org_id,
    ).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

@router.get("/", response_model=List[link_schema.Link])
def read_links(
    response: Response,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    search: Optional[str] = None,
    campaign_id: Optional[int] = None,
    is_active: Optional[bool] = None,
    tag: Optional[str] = None,
    protected_only: Optional[bool] = None,
    has_expiry: Optional[bool] = None,
    sort_by: Literal["newest", "oldest", "most_clicked", "least_clicked", "expiring_soon"] = "newest",
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    org_ctx: OrgContext = Depends(deps.get_current_org)
):
    filters = {
        "search": search,
        "campaign_id": campaign_id,
        "is_active": is_active,
        "tag": tag,
        "protected_only": protected_only,
        "has_expiry": has_expiry,
    }
    # Admins/owners see all org links, members see only their own UNLESS privacy is disabled
    show_all = (
        org_ctx.role in ("owner", "admin") or
        current_user.is_superuser or
        not org_ctx.org.is_link_privacy_enabled
    )

    owner_filter = None if show_all else current_user.id
    items, total = crud_link.get_links_with_count(
        db,
        org_id=org_ctx.org.id,
        owner_id=owner_filter,
        skip=skip,
        limit=limit,
        filters=filters,
        sort_by=sort_by,
    )
    response.headers["X-Total-Count"] = str(total)
    return items


@router.get("/tags")
def read_link_tags(
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    org_ctx: OrgContext = Depends(deps.get_current_org),
):
    show_all = (
        org_ctx.role in ("owner", "admin") or
        current_user.is_superuser or
        not org_ctx.org.is_link_privacy_enabled
    )
    owner_filter = None if show_all else current_user.id
    return crud_link.get_org_tags(db, org_id=org_ctx.org.id, owner_id=owner_filter)

@router.post("/", response_model=link_schema.Link)
def create_link(
    link: link_schema.LinkCreate, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(deps.get_current_active_user),
    org_ctx: OrgContext = Depends(deps.get_current_org)
):
    if not current_user.is_approved and not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="User not approved to create links")

    _validate_campaign_in_org(db, link.campaign_id, org_ctx.org.id)
    db_link = crud_link.create_link(db=db, link=link, owner_id=current_user.id, org_id=org_ctx.org.id)
    if not db_link:
        raise HTTPException(status_code=400, detail="Short code already exists")
    
    crud_audit.create_audit_entry(
        db, user_id=current_user.id, action="create",
        target_type="link", target_id=db_link.id,
        details={
            "short_code": db_link.short_code,
            "summary": f"Created link /{db_link.short_code} → {db_link.original_url[:80]}"
        },
        org_id=org_ctx.org.id
    )
    return db_link

@router.post("/bulk", response_model=List[link_schema.Link])
def create_links_bulk(
    links: List[link_schema.LinkCreate],
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    org_ctx: OrgContext = Depends(deps.get_current_org)
):
    if not current_user.is_approved and not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="User not approved to create links")

    for link_item in links:
        _validate_campaign_in_org(db, link_item.campaign_id, org_ctx.org.id)
    return crud_link.create_links_bulk(db=db, links=links, owner_id=current_user.id, org_id=org_ctx.org.id)

@router.put("/bulk", response_model=List[link_schema.Link])
def update_links_bulk(
    bulk_update: link_schema.LinkBulkUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    org_ctx: OrgContext = Depends(deps.get_current_org)
):
    if not current_user.is_approved and not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="User not approved to update links")

    # Members can only bulk-update their own links, and only if allowed by org settings
    is_admin_or_super = org_ctx.role in ("owner", "admin") or current_user.is_superuser
    if not is_admin_or_super and not org_ctx.org.allow_member_edit:
        raise HTTPException(status_code=403, detail="Member editing is disabled for this organization")

    _validate_campaign_in_org(db, bulk_update.campaign_id, org_ctx.org.id)

    owner_filter = None if is_admin_or_super else current_user.id
    updated = crud_link.update_links_bulk(db=db, bulk_update=bulk_update, owner_id=owner_filter, org_id=org_ctx.org.id)
    
    # Build summary of what fields were changed
    changed_fields = []
    update_data = bulk_update.dict(exclude={'link_ids'}, exclude_unset=True) if hasattr(bulk_update, 'dict') else {}
    for k, v in update_data.items():
        if v is not None:
            changed_fields.append(k.replace('_', ' '))
    fields_str = ', '.join(changed_fields) if changed_fields else 'bulk fields'
    
    for link in updated:
        crud_audit.create_audit_entry(
            db, user_id=current_user.id, action="update",
            target_type="link", target_id=link.id,
            details={
                "short_code": link.short_code,
                "bulk_update": True,
                "summary": f"Bulk edit /{link.short_code}: updated {fields_str}"
            },
            org_id=org_ctx.org.id
        )
    return updated

@router.put("/{link_id}", response_model=link_schema.Link)
def update_link(
    link_id: int,
    link_in: link_schema.LinkCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    org_ctx: OrgContext = Depends(deps.get_current_org)
):
    if not current_user.is_approved and not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="User not approved to update links")

    link = crud_link.get_link(db, link_id=link_id)
    if not link:
        raise HTTPException(status_code=404, detail="Link not found")
    if link.org_id != org_ctx.org.id:
        raise HTTPException(status_code=404, detail="Link not found")
    # Members can only edit their own links, and only if allowed by org settings
    if org_ctx.role not in ("owner", "admin") and not current_user.is_superuser:
        if link.owner_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not enough permissions")
        if not org_ctx.org.allow_member_edit:
            raise HTTPException(status_code=403, detail="Member editing is disabled for this organization")

    _validate_campaign_in_org(db, link_in.campaign_id, org_ctx.org.id)

    # Snapshot previous values before crud_link.update_link mutates `link` in place
    old_original_url = link.original_url
    old_short_code = link.short_code
    old_is_active = link.is_active
    old_campaign_id = link.campaign_id
    old_title = link.title
    old_tags = link.tags
    old_expires_at = link.expires_at
    old_require_login = link.require_login
    old_redirect_type = link.redirect_type

    updated_link = crud_link.update_link(db=db, db_link=link, link_update=link_in)
    if not updated_link:
        raise HTTPException(status_code=400, detail="Short code already exists")
    
    # Build change summary
    changes = []
    if old_original_url != updated_link.original_url:
        changes.append(f"url → {updated_link.original_url[:60]}")
    if old_short_code != updated_link.short_code:
        changes.append(f"slug → /{updated_link.short_code}")
    if old_is_active != updated_link.is_active:
        changes.append(f"{'activated' if updated_link.is_active else 'deactivated'}")
    if old_campaign_id != updated_link.campaign_id:
        changes.append("campaign changed")
    if old_title != updated_link.title:
        changes.append(f"title → {updated_link.title or '(cleared)'}")
    if old_tags != updated_link.tags:
        changes.append("tags updated")
    if old_expires_at != updated_link.expires_at:
        changes.append("expiration changed")
    if old_require_login != updated_link.require_login:
        changes.append(f"require login → {'yes' if updated_link.require_login else 'no'}")
    if old_redirect_type != updated_link.redirect_type:
        changes.append(f"redirect → {updated_link.redirect_type}")
    summary = f"Updated /{updated_link.short_code}: {', '.join(changes)}" if changes else f"Updated /{updated_link.short_code} (no visible changes)"
    
    crud_audit.create_audit_entry(
        db, user_id=current_user.id, action="update",
        target_type="link", target_id=updated_link.id,
        details={"short_code": updated_link.short_code, "summary": summary},
        org_id=org_ctx.org.id
    )
    return updated_link

@router.delete("/{link_id}", response_model=link_schema.Link)
def delete_link(
    link_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    org_ctx: OrgContext = Depends(deps.get_current_org)
):
    link = crud_link.get_link(db, link_id=link_id)
    if not link:
        raise HTTPException(status_code=404, detail="Link not found")
    if link.org_id != org_ctx.org.id:
        raise HTTPException(status_code=404, detail="Link not found")
    # Members can only delete their own links, and only if allowed by org settings
    if org_ctx.role not in ("owner", "admin") and not current_user.is_superuser:
        if link.owner_id != current_user.id:
            raise HTTPException(status_code=403, detail="Not enough permissions")
        if not org_ctx.org.allow_member_delete:
            raise HTTPException(status_code=403, detail="Member deletion is disabled for this organization")
    
    crud_audit.create_audit_entry(
        db, user_id=current_user.id, action="delete",
        target_type="link", target_id=link.id,
        details={
            "short_code": link.short_code,
            "summary": f"Deleted /{link.short_code} → {link.original_url[:80]}"
        },
        org_id=org_ctx.org.id
    )
    crud_link.delete_link(db, db_link=link)
    return link


@router.get("/{short_code}/stats", response_model=link_schema.Link)
def get_link_stats(
    short_code: str,
    time_range: TimeRange = "30d",
    exclude_crawlers: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    org_ctx: OrgContext = Depends(deps.get_current_org)
):
    link = crud_link.get_link_by_code(db, short_code=short_code)
    if not link:
        raise HTTPException(status_code=404, detail="Link not found")

    # Permission: must be in the same org (or superuser)
    if link.org_id != org_ctx.org.id and not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not authorized to view stats for this link")

    # Members can only view their own link stats
    if link.owner_id != current_user.id and not current_user.is_superuser and org_ctx.role not in ("owner", "admin"):
        raise HTTPException(status_code=403, detail="Not authorized to view stats for this link")

    # Aggregate Stats
    from sqlalchemy import func
    from app.models.analytics import ClickEvent

    total_tracked_all_time = db.query(func.count(ClickEvent.id)).filter(
        ClickEvent.link_id == link.id
    ).scalar() or 0
    link.clicks = max(link.clicks or 0, total_tracked_all_time)

    cutoff = get_time_range_cutoff(time_range)
    events_query = db.query(ClickEvent).filter(ClickEvent.link_id == link.id)
    if cutoff is not None:
        events_query = events_query.filter(ClickEvent.timestamp >= cutoff)
    events = events_query.all()

    agg = aggregate_click_events(
        events,
        time_range=time_range,
        exclude_crawlers=exclude_crawlers,
    )

    link.clicks_over_time = agg["clicks_over_time"]
    link.top_countries = agg["top_countries"]
    link.top_referrers = agg["top_referrers"]
    link.device_breakdown = agg["device_breakdown"]
    link.browser_breakdown = agg["browser_breakdown"]
    link.os_breakdown = agg["os_breakdown"]
    link.visitor_type_breakdown = agg["visitor_type_breakdown"]

    return link
