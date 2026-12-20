from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class DocumentUploadInput(BaseModel):
    name: str
    size: Optional[int] = 122880
    condition: Optional[str] = "Readable"


class ClaimCreateRequest(BaseModel):
    farmer_name: str = Field(..., min_length=2)
    farmer_phone: str = ""
    tenure_type: str = "Smallholder"
    village: str = Field(..., min_length=2)
    district: str = Field(..., min_length=2)
    state: str = "Maharashtra"
    state_code: str = "MH"
    disaster_type: str = Field(..., pattern="^(flood|fire)$")
    disaster_date: str
    survey_number: str = ""
    area_ha: float = Field(gt=0, default=1.0)
    lat: float = 16.715
    lng: float = 74.585
    geometry: Optional[Dict[str, Any]] = None
    season: str = "Kharif 2026"
    declared_crops: List[str] = Field(default_factory=lambda: ["Soybean"])
    documents: List[DocumentUploadInput] = Field(default_factory=list)


class ClaimUpdateRequest(BaseModel):
    status: Optional[str] = Field(
        default=None,
        pattern="^(draft|submitted|under_review|needs_evidence|forwarded_for_decision)$",
    )
    remark: Optional[str] = None
    actor_name: str = "Ananya Verma, IAS"
    actor_role: str = "officer"


class AttestationCreateRequest(BaseModel):
    name: str = Field(..., min_length=2)
    phone: str = ""
    role: str = Field(default="witness", pattern="^(witness|official)$")
    relationship: str = "Adjacent Parcel Neighbour"
    crop_observed: str = Field(..., min_length=1)
    observation: str = Field(..., min_length=5)
    date_range: str = ""
    confidence: str = Field(default="Medium", pattern="^(Low|Medium|High)$")
    geotag: Optional[Dict[str, float]] = None
    device_hash: Optional[str] = None
