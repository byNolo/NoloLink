from typing import Optional
from sqlalchemy.orm import Session

from app.models.utm_preset import UtmPreset
from app.schemas.utm_preset import UtmPresetCreate, UtmPresetUpdate


def get_utm_preset(db: Session, preset_id: int) -> Optional[UtmPreset]:
    return db.query(UtmPreset).filter(UtmPreset.id == preset_id).first()


def get_utm_presets(db: Session, org_id: int, skip: int = 0, limit: int = 100) -> list[UtmPreset]:
    return (
        db.query(UtmPreset)
        .filter(UtmPreset.org_id == org_id)
        .order_by(UtmPreset.name.asc(), UtmPreset.id.asc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def create_utm_preset(db: Session, preset: UtmPresetCreate, org_id: int, user_id: int) -> UtmPreset:
    db_preset = UtmPreset(**preset.model_dump(), org_id=org_id, created_by=user_id)
    db.add(db_preset)
    db.commit()
    db.refresh(db_preset)
    return db_preset


def update_utm_preset(db: Session, db_preset: UtmPreset, preset_update: UtmPresetUpdate) -> UtmPreset:
    update_data = preset_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_preset, key, value)
    db.add(db_preset)
    db.commit()
    db.refresh(db_preset)
    return db_preset


def delete_utm_preset(db: Session, db_preset: UtmPreset) -> None:
    db.delete(db_preset)
    db.commit()
