from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db.base import Base

class Link(Base):
    __tablename__ = "links"

    id = Column(Integer, primary_key=True, index=True)
    short_code = Column(String, unique=True, index=True, nullable=False)
    original_url = Column(String, nullable=False)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    org_id = Column(Integer, ForeignKey("organizations.id"), nullable=True, index=True)
    is_active = Column(Boolean, default=True)
    is_deleted = Column(Boolean, default=False)
    track_activity = Column(Boolean, default=True) # New: Enable/Disable detailed tracking
    
    # New Features
    title = Column(String, nullable=True)
    tags = Column(String, nullable=True) # JSON list of tags
    redirect_type = Column(Integer, default=302)
    campaign_id = Column(Integer, ForeignKey("campaigns.id"), nullable=True)

    clicks = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Access Control
    password_hash = Column(String, nullable=True)
    require_login = Column(Boolean, default=False)
    allowed_emails = Column(String, nullable=True)  # JSON list of emails
    expires_at = Column(DateTime(timezone=True), nullable=True)

    # UTM Parameters
    utm_source = Column(String, nullable=True)
    utm_medium = Column(String, nullable=True)
    utm_campaign = Column(String, nullable=True)
    utm_term = Column(String, nullable=True)
    utm_content = Column(String, nullable=True)



    # Relationships
    owner = relationship("User", backref="links")
    organization = relationship("Organization", back_populates="links")
    campaign = relationship("Campaign", back_populates="links")
    events = relationship("ClickEvent", back_populates="link", cascade="all, delete-orphan")

    @property
    def has_password(self) -> bool:
        return bool(self.password_hash)
