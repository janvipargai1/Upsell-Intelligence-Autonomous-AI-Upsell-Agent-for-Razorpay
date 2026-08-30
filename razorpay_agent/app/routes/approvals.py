"""Human-in-the-loop endpoints. Anything the policy engine marked
'needs_human' waits here until a person approves or rejects it."""
import datetime as dt
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Offer, Product, Customer
from app.schemas import OfferOut, ApprovalDecision
from app.razorpay_client import create_payment_link
from app.policy_engine import record_spend
from app.audit import log_event

router = APIRouter(prefix="/approvals", tags=["approvals"])


def _to_offer_out(offer: Offer) -> OfferOut:
    return OfferOut(
        id=offer.id,
        customer_id=offer.customer_id,
        recommended_product_id=offer.recommended_product_id,
        recommended_product_name=offer.recommended_product.name if offer.recommended_product else None,
        discount_percent=offer.discount_percent,
        offer_amount_inr=offer.offer_amount_inr,
        llm_reasoning=offer.llm_reasoning,
        offer_copy=offer.offer_copy,
        policy_decision=offer.policy_decision,
        policy_reason=offer.policy_reason,
        status=offer.status,
        requires_approval=offer.requires_approval,
        razorpay_payment_link_url=offer.razorpay_payment_link_url,
        created_at=offer.created_at,
        decided_at=offer.decided_at,
    )


@router.get("/pending", response_model=List[OfferOut])
def list_pending(db: Session = Depends(get_db)):
    offers = db.query(Offer).filter(Offer.status == "pending_approval").order_by(Offer.created_at.desc()).all()
    return [_to_offer_out(o) for o in offers]


@router.post("/{offer_id}/decide", response_model=OfferOut)
def decide(offer_id: int, decision: ApprovalDecision, db: Session = Depends(get_db)):
    offer = db.query(Offer).get(offer_id)
    if not offer:
        raise HTTPException(status_code=404, detail="Offer not found")
    if offer.status != "pending_approval":
        raise HTTPException(status_code=400, detail=f"Offer is not pending (current status: {offer.status})")

    offer.decided_at = dt.datetime.utcnow()

    if not decision.approve:
        offer.status = "rejected"
        db.add(offer)
        db.commit()
        log_event(db, "HUMAN_DECISION", f"Human REJECTED offer #{offer.id}. Note: {decision.note or '-'}",
                   actor="human", offer_id=offer.id)
        db.refresh(offer)
        return _to_offer_out(offer)

    log_event(db, "HUMAN_DECISION", f"Human APPROVED offer #{offer.id}. Note: {decision.note or '-'}",
               actor="human", offer_id=offer.id)

    customer = db.query(Customer).get(offer.customer_id)
    recommended = db.query(Product).get(offer.recommended_product_id)

    log_event(db, "PAYMENT_ATTEMPT",
               f"Attempting Razorpay payment link after human approval, offer #{offer.id}.",
               offer_id=offer.id)
    result = create_payment_link(
        amount_inr=offer.offer_amount_inr,
        description=f"Upsell: {recommended.name}",
        customer_email=customer.email,
    )

    if result.success:
        offer.status = "completed"
        offer.razorpay_payment_link_id = result.payment_link_id
        offer.razorpay_payment_link_url = result.payment_link_url
        record_spend(db, offer.offer_amount_inr)
        log_event(db, "PAYMENT_SUCCEEDED", f"Payment link created: {result.payment_link_url}",
                   status="success", offer_id=offer.id)
    else:
        offer.status = "failed"
        log_event(db, "PAYMENT_FAILED", f"Payment link creation failed: {result.error}",
                   status="error", offer_id=offer.id)

    db.add(offer)
    db.commit()
    db.refresh(offer)
    return _to_offer_out(offer)
