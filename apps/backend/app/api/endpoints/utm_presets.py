from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api import deps
from app.api.deps import OrgContext
from app.crud import audit as crud_audit
from app.crud import utm_preset as crud_preset
from app.db.session import get_db
from app.models.user import User
from app.schemas.utm_preset import UtmPreset, UtmPresetCreate, UtmPresetUpdate

router = APIRouter()


@router.get("/", response_model=List[UtmPreset])
def read_utm_presets(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    org_ctx: OrgContext = Depends(deps.get_current_org),
):
    return crud_preset.get_utm_presets(db, org_id=org_ctx.org.id, skip=skip, limit=limit)


@router.post("/", response_model=UtmPreset)
def create_utm_preset(
    preset_in: UtmPresetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    org_ctx: OrgContext = Depends(deps.get_current_org),
):
    if not current_user.is_approved and not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="User not approved to create UTM presets")

    db_preset = crud_preset.create_utm_preset(
        db=db,
        preset=preset_in,
        org_id=org_ctx.org.id,
        user_id=current_user.id,
    )
    crud_audit.create_audit_entry(
        db,
        user_id=current_user.id,
        action="create",
        target_type="utm_preset",
        target_id=db_preset.id,
        details={"name": db_preset.name, "summary": f"Created UTM preset '{db_preset.name}'"},
        org_id=org_ctx.org.id,
    )
    return db_preset


@router.put("/{preset_id}", response_model=UtmPreset)
def update_utm_preset(
    preset_id: int,
    preset_in: UtmPresetUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    org_ctx: OrgContext = Depends(deps.get_current_org),
):
    preset = crud_preset.get_utm_preset(db, preset_id=preset_id)
    if not preset or preset.org_id != org_ctx.org.id:
        raise HTTPException(status_code=404, detail="UTM preset not found")

    is_admin_or_super = org_ctx.role in ("owner", "admin") or current_user.is_superuser
    if not is_admin_or_super:
        if preset.created_by != current_user.id:
            raise HTTPException(status_code=403, detail="Not enough permissions")
        if not org_ctx.org.allow_member_edit:
            raise HTTPException(status_code=403, detail="Member editing is disabled for this organization")

    old_name = preset.name
    updated = crud_preset.update_utm_preset(db=db, db_preset=preset, preset_update=preset_in)
    summary = (
        f"Renamed UTM preset '{old_name}' → '{updated.name}'"
        if old_name != updated.name
        else f"Updated UTM preset '{updated.name}'"
    )
    crud_audit.create_audit_entry(
        db,
        user_id=current_user.id,
        action="update",
        target_type="utm_preset",
        target_id=updated.id,
        details={"name": updated.name, "summary": summary},
        org_id=org_ctx.org.id,
    )
    return updated


@router.delete("/{preset_id}")
def delete_utm_preset(
    preset_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(deps.get_current_active_user),
    org_ctx: OrgContext = Depends(deps.get_current_org),
):
    preset = crud_preset.get_utm_preset(db, preset_id=preset_id)
    if not preset or preset.org_id != org_ctx.org.id:
        raise HTTPException(status_code=404, detail="UTM preset not found")

    is_admin_or_super = org_ctx.role in ("owner", "admin") or current_user.is_superuser
    if not is_admin_or_super:
        if preset.created_by != current_user.id:
            raise HTTPException(status_code=403, detail="Not enough permissions")
        if not org_ctx.org.allow_member_delete:
            raise HTTPException(status_code=403, detail="Member deletion is disabled for this organization")

    crud_audit.create_audit_entry(
        db,
        user_id=current_user.id,
        action="delete",
        target_type="utm_preset",
        target_id=preset.id,
        details={"name": preset.name, "summary": f"Deleted UTM preset '{preset.name}'"},
        org_id=org_ctx.org.id,
    )
    crud_preset.delete_utm_preset(db=db, db_preset=preset)
    return {"ok": True}
