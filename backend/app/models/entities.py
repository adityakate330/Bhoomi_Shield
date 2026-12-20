from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from app.database import Base


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


class Claim(Base):
    __tablename__ = "claims"

    id = Column(String(40), primary_key=True, index=True)
    created_at = Column(String(40), default=utc_now_iso, nullable=False)
    updated_at = Column(String(40), default=utc_now_iso, nullable=False)
    status = Column(String(40), default="submitted", nullable=False, index=True)
    disaster_type = Column(String(20), nullable=False, index=True)
    disaster_date = Column(String(20), nullable=False)
    season = Column(String(40), default="Kharif 2026", nullable=False)

    # Farmer metadata
    farmer_name = Column(String(120), nullable=False)
    farmer_phone = Column(String(40), default="", nullable=False)
    tenure_type = Column(String(40), default="Smallholder", nullable=False)
    village = Column(String(80), nullable=False, index=True)
    district = Column(String(80), nullable=False, index=True)
    state = Column(String(80), nullable=False)

    # Parcel metadata
    parcel_id = Column(String(40), nullable=False)
    survey_number = Column(String(40), nullable=False)
    area_ha = Column(Float, nullable=False, default=1.0)
    estimated_affected_ha = Column(Float, nullable=False, default=0.5)
    center_lat = Column(Float, nullable=False)
    center_lng = Column(Float, nullable=False)
    geometry = Column(JSON, nullable=False)
    parcel_source = Column(String(120), default="ISRO Bhuvan Cadastral (synthetic)")

    # Satellite / scoring inputs
    declared_crops = Column(JSON, nullable=False, default=list)
    boundary_quality = Column(Float, nullable=False, default=0.75)
    disaster_overlap_pct = Column(Float, nullable=False, default=65.0)
    ndvi_continuity = Column(Float, nullable=False, default=0.75)
    has_conflict = Column(Boolean, nullable=False, default=False)
    conflict_summary = Column(Text, nullable=True)
    ndvi_series = Column(JSON, nullable=False, default=list)
    satellite_sources = Column(JSON, nullable=False, default=list)

    # Computed summary fields
    evidence_completeness_score = Column(Integer, nullable=False, default=0)
    confidence_label = Column(String(20), nullable=False, default="Low")
    head_hash = Column(String(64), nullable=False, default="")
    is_synthetic = Column(Boolean, nullable=False, default=True)

    attestations = relationship("Attestation", back_populates="claim", cascade="all, delete-orphan")
    documents = relationship("DocumentRecord", back_populates="claim", cascade="all, delete-orphan")
    officer_remarks = relationship("OfficerRemark", back_populates="claim", cascade="all, delete-orphan")
    audit_chain = relationship(
        "AuditEvent",
        back_populates="claim",
        cascade="all, delete-orphan",
        order_by="AuditEvent.seq.asc()",
    )


class Attestation(Base):
    __tablename__ = "attestations"

    id = Column(String(64), primary_key=True)
    claim_id = Column(String(40), ForeignKey("claims.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(120), nullable=False)
    role = Column(String(20), nullable=False)  # witness | official
    relationship_label = Column(String(100), nullable=False)
    phone_masked = Column(String(40), default="", nullable=False)
    crop_observed = Column(String(80), nullable=False)
    observation = Column(Text, nullable=False)
    date_range = Column(String(80), nullable=False)
    confidence = Column(String(20), default="Medium", nullable=False)
    geotag = Column(JSON, nullable=True)
    timestamp = Column(String(40), default=utc_now_iso, nullable=False)
    device_hash = Column(String(64), nullable=False)
    flags = Column(JSON, nullable=False, default=list)
    conflict_note = Column(Text, nullable=True)
    record_hash = Column(String(64), nullable=False)

    claim = relationship("Claim", back_populates="attestations")


class DocumentRecord(Base):
    __tablename__ = "documents"

    id = Column(String(64), primary_key=True)
    claim_id = Column(String(40), ForeignKey("claims.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    doc_type = Column(String(40), default="land_or_crop", nullable=False)
    uploaded_at = Column(String(40), default=utc_now_iso, nullable=False)
    file_size_kb = Column(Integer, default=120, nullable=False)
    condition = Column(String(60), default="Readable", nullable=False)
    sha256 = Column(String(64), nullable=False)

    claim = relationship("Claim", back_populates="documents")


class OfficerRemark(Base):
    __tablename__ = "officer_remarks"

    id = Column(String(64), primary_key=True)
    claim_id = Column(String(40), ForeignKey("claims.id", ondelete="CASCADE"), nullable=False, index=True)
    author = Column(String(120), nullable=False)
    role = Column(String(30), default="officer", nullable=False)
    text = Column(Text, nullable=False)
    timestamp = Column(String(40), default=utc_now_iso, nullable=False)

    claim = relationship("Claim", back_populates="officer_remarks")


class AuditEvent(Base):
    __tablename__ = "audit_events"

    id = Column(String(64), primary_key=True)
    claim_id = Column(String(40), ForeignKey("claims.id", ondelete="CASCADE"), nullable=False, index=True)
    seq = Column(Integer, nullable=False)
    event_type = Column(String(50), nullable=False)
    actor_role = Column(String(30), nullable=False)
    actor_name = Column(String(120), nullable=False)
    timestamp = Column(String(40), default=utc_now_iso, nullable=False)
    payload_digest = Column(String(64), nullable=False)
    prev_hash = Column(String(64), nullable=False)
    record_hash = Column(String(64), nullable=False)
    summary = Column(Text, nullable=False)

    claim = relationship("Claim", back_populates="audit_chain")
