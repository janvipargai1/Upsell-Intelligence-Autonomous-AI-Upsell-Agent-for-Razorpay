"""Pydantic request/response schemas. Kept separate from SQLAlchemy models
on purpose -- the API contract shouldn't be forced to match the DB shape,
and this is exactly what you hand to v0.dev / your frontend as the source
of truth for the UI's data shape."""
import datetime as dt
from typing import Optional, List

from pydantic import BaseModel


class CartEventIn(BaseModel):
    customer_id: int
    product_id: int
    quantity: int = 1
    # Optional: forces a specific failure mode for demo purposes.
    # One of: "api_timeout", "invalid_payload", "budget_cap" or None.
    simulate_failure: Optional[str] = None


class OfferOut(BaseModel):
    id: int
    customer_id: int
    recommended_product_id: int
    recommended_product_name: Optional[str] = None
    discount_percent: float
    offer_amount_inr: float
    llm_reasoning: str
    offer_copy: str
    policy_decision: str
    policy_reason: str
    status: str
    requires_approval: bool
    razorpay_payment_link_url: Optional[str] = None
    created_at: dt.datetime
    decided_at: Optional[dt.datetime] = None

    class Config:
        from_attributes = True


class ApprovalDecision(BaseModel):
    approve: bool
    note: Optional[str] = None


class AuditLogOut(BaseModel):
    id: int
    timestamp: dt.datetime
    event_type: str
    actor: str
    offer_id: Optional[int] = None
    status: str
    details: str

    class Config:
        from_attributes = True


class ProductOut(BaseModel):
    id: int
    name: str
    category: str
    price_inr: float
    description: str

    class Config:
        from_attributes = True


class ProductIn(BaseModel):
    name: str
    category: str
    price_inr: float
    description: str = ""


class CustomerIn(BaseModel):
    name: str
    email: str
