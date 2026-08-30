"""
THE RULES ENGINE. Plain, deterministic Python -- no LLM calls in here.

This is intentional and is the core "Safety & Control" argument for the
whole project: the LLM can suggest and explain, but only these functions
decide whether real money moves, and every decision returns a plain-English
reason that goes straight into the audit log.
"""
import datetime as dt
from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.config import settings
from app.models import Offer, BudgetTracker


@dataclass
class PolicyResult:
    decision: str   # "auto_approve" | "needs_human" | "reject"
    reason: str


def _today_str() -> str:
    return dt.date.today().isoformat()


def get_or_create_budget_row(db: Session) -> BudgetTracker:
    row = db.query(BudgetTracker).filter_by(date=_today_str()).first()
    if row is None:
        row = BudgetTracker(date=_today_str(), amount_spent_inr=0.0)
        db.add(row)
        db.commit()
        db.refresh(row)
    return row


def check_budget_cap(db: Session, additional_amount_inr: float) -> bool:
    row = get_or_create_budget_row(db)
    return (row.amount_spent_inr + additional_amount_inr) <= settings.daily_budget_cap_inr


def check_discount_limit(discount_percent: float) -> bool:
    return 0 <= discount_percent <= settings.max_discount_percent


def check_offer_frequency(db: Session, customer_id: int) -> bool:
    since = dt.datetime.utcnow() - dt.timedelta(days=1)
    count = (
        db.query(Offer)
        .filter(Offer.customer_id == customer_id, Offer.created_at >= since)
        .count()
    )
    return count < settings.max_offers_per_customer_per_day


def evaluate_offer(db: Session, customer_id: int, discount_percent: float, offer_amount_inr: float) -> PolicyResult:
    """Runs every rule in order and stops at the first failure, so the
    reason returned is always the *actual* blocking rule -- important for
    the audit trail to be genuinely explainable, not just a generic 'no'."""

    if not check_discount_limit(discount_percent):
        return PolicyResult(
            "reject",
            f"Discount {discount_percent:.0f}% exceeds max allowed "
            f"{settings.max_discount_percent:.0f}%.",
        )

    if not check_offer_frequency(db, customer_id):
        return PolicyResult(
            "reject",
            f"Customer already received {settings.max_offers_per_customer_per_day} "
            f"offers in the last 24 hours.",
        )

    if not check_budget_cap(db, offer_amount_inr):
        return PolicyResult(
            "reject",
            f"Offer amount INR {offer_amount_inr:.2f} would exceed today's "
            f"budget cap of INR {settings.daily_budget_cap_inr:.2f}.",
        )

    if offer_amount_inr > settings.human_approval_threshold_inr:
        return PolicyResult(
            "needs_human",
            f"Offer amount INR {offer_amount_inr:.2f} is above the human-approval "
            f"threshold of INR {settings.human_approval_threshold_inr:.2f}.",
        )

    return PolicyResult(
        "auto_approve",
        f"Within budget, within discount limit, within frequency limit, and "
        f"under the INR {settings.human_approval_threshold_inr:.2f} auto-approve threshold.",
    )


def record_spend(db: Session, amount_inr: float) -> None:
    row = get_or_create_budget_row(db)
    row.amount_spent_inr += amount_inr
    db.add(row)
    db.commit()
