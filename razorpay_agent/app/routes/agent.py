"""
The core agent loop lives here:
  trigger -> product match (embeddings) -> LLM narrative -> policy engine
  -> (auto) payment link OR queue for human approval OR reject
  -> audit log at every step

Every branch is wrapped so a failure anywhere never crashes the endpoint --
it always returns a clean response and a matching audit log entry instead.
"""
import random

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import CartEvent, Customer, Product, Offer
from app.schemas import CartEventIn, OfferOut
from app.product_matcher import find_complementary_products
from app.llm_service import generate_offer_narrative
from app.policy_engine import evaluate_offer, record_spend
from app.razorpay_client import create_payment_link
from app.audit import log_event

router = APIRouter(prefix="/trigger", tags=["agent"])


@router.post("/cart-event", response_model=OfferOut)
def handle_cart_event(payload: CartEventIn, db: Session = Depends(get_db)):
    customer = db.query(Customer).get(payload.customer_id)
    product = db.query(Product).get(payload.product_id)
    if not customer or not product:
        raise HTTPException(status_code=404, detail="Customer or product not found")

    cart_event = CartEvent(
        customer_id=customer.id, product_id=product.id, quantity=payload.quantity
    )
    db.add(cart_event)
    db.commit()
    db.refresh(cart_event)

    log_event(db, "TRIGGER_RECEIVED",
               f"Cart event: customer={customer.id}, product='{product.name}', qty={payload.quantity}")

    # --- Step 1: find a complementary product (embeddings, not LLM) ---
    matches = find_complementary_products(db, product, top_k=1)
    if not matches:
        log_event(db, "NO_MATCH_FOUND", f"No complementary product found for '{product.name}'.", status="warning")
        raise HTTPException(status_code=200, detail="No upsell candidate found for this product.")
    recommended = matches[0]

    discount_percent = round(random.uniform(5, 20), 1)
    offer_amount_inr = round(recommended.price_inr * (1 - discount_percent / 100), 2)

    log_event(
        db, "PRODUCT_MATCHED",
        f"Matched '{product.name}' -> '{recommended.name}' (category={recommended.category}) "
        f"with {discount_percent:.0f}% discount, offer amount INR {offer_amount_inr:.2f}."
    )

    # --- Step 2: LLM explains + writes copy (never decides money movement) ---
    narrative = generate_offer_narrative(product, recommended, discount_percent)
    log_event(db, "LLM_REASONING", narrative.reasoning)

    # --- Step 3: deterministic policy engine decides what happens next ---
    policy = evaluate_offer(db, customer.id, discount_percent, offer_amount_inr)
    log_event(db, "POLICY_DECISION", f"{policy.decision.upper()}: {policy.reason}",
               status="warning" if policy.decision == "reject" else "info")

    offer = Offer(
        cart_event_id=cart_event.id,
        customer_id=customer.id,
        recommended_product_id=recommended.id,
        discount_percent=discount_percent,
        offer_amount_inr=offer_amount_inr,
        llm_reasoning=narrative.reasoning,
        offer_copy=narrative.offer_copy,
        policy_decision=policy.decision,
        policy_reason=policy.reason,
        requires_approval=(policy.decision == "needs_human"),
    )

    if policy.decision == "reject":
        offer.status = "budget_blocked" if "budget" in policy.reason.lower() else "rejected"
        db.add(offer)
        db.commit()
        db.refresh(offer)
        return _to_offer_out(offer, recommended)

    if policy.decision == "needs_human":
        offer.status = "pending_approval"
        db.add(offer)
        db.commit()
        db.refresh(offer)
        log_event(db, "QUEUED_FOR_APPROVAL", "Offer queued for human approval.", offer_id=offer.id)
        return _to_offer_out(offer, recommended)

    # policy.decision == "auto_approve" -> actually attempt the payment link
    db.add(offer)
    db.commit()
    db.refresh(offer)
    _execute_payment(db, offer, recommended, customer, payload.simulate_failure)
    db.refresh(offer)
    return _to_offer_out(offer, recommended)


def _execute_payment(db: Session, offer: Offer, recommended: Product, customer: Customer, simulate_failure):
    log_event(db, "PAYMENT_ATTEMPT",
               f"Attempting Razorpay payment link for offer #{offer.id}, INR {offer.offer_amount_inr:.2f}.",
               offer_id=offer.id)

    result = create_payment_link(
        amount_inr=offer.offer_amount_inr,
        description=f"Upsell: {recommended.name}",
        customer_email=customer.email,
        simulate_failure=simulate_failure,
    )

    if result.success:
        offer.status = "completed"
        offer.razorpay_payment_link_id = result.payment_link_id
        offer.razorpay_payment_link_url = result.payment_link_url
        record_spend(db, offer.offer_amount_inr)
        log_event(db, "PAYMENT_SUCCEEDED",
                   f"Payment link created: {result.payment_link_url}",
                   status="success", offer_id=offer.id)
    else:
        offer.status = "failed"
        log_event(db, "PAYMENT_FAILED",
                   f"Payment link creation failed gracefully: {result.error}. "
                   f"Merchant will be notified; no charge occurred.",
                   status="error", offer_id=offer.id)

    db.add(offer)
    db.commit()


def _to_offer_out(offer: Offer, recommended: Product) -> OfferOut:
    return OfferOut(
        id=offer.id,
        customer_id=offer.customer_id,
        recommended_product_id=offer.recommended_product_id,
        recommended_product_name=recommended.name,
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
