"""
Thin wrapper around the Razorpay REST API (test mode), called directly via
httpx instead of the `razorpay` SDK -- this avoids a packaging issue where
the SDK depends on `pkg_resources` (from `setuptools`), which some Windows/
newer-Python environments don't have out of the box. Calling the REST API
directly means one less thing that can break in setup.

Includes:
  - retry with backoff for transient failures
  - a simple circuit breaker so repeated failures stop hammering the API
  - hooks to deliberately simulate the 3 failure modes for the demo

This is the ONLY place in the codebase allowed to touch real payment
creation -- everything upstream (LLM, matcher, policy engine) just
produces a decision that either does or doesn't reach this file.
"""
import time
from dataclasses import dataclass
from typing import Optional

import httpx

from app.config import settings

RAZORPAY_API_BASE = "https://api.razorpay.com/v1"


class PaymentApiTimeoutError(Exception):
    pass


class InvalidPayloadError(Exception):
    pass


@dataclass
class PaymentLinkResult:
    success: bool
    payment_link_id: Optional[str] = None
    payment_link_url: Optional[str] = None
    error: Optional[str] = None


class _CircuitBreaker:
    """Opens (blocks calls) after N consecutive failures, so a dead
    Razorpay API doesn't get hammered by every incoming cart event."""

    def __init__(self, failure_threshold: int = 3, cooldown_seconds: int = 30):
        self.failure_threshold = failure_threshold
        self.cooldown_seconds = cooldown_seconds
        self.consecutive_failures = 0
        self.opened_at: Optional[float] = None

    def is_open(self) -> bool:
        if self.opened_at is None:
            return False
        if time.time() - self.opened_at > self.cooldown_seconds:
            # cooldown elapsed -- allow a trial call through
            self.opened_at = None
            self.consecutive_failures = 0
            return False
        return True

    def record_success(self):
        self.consecutive_failures = 0
        self.opened_at = None

    def record_failure(self):
        self.consecutive_failures += 1
        if self.consecutive_failures >= self.failure_threshold:
            self.opened_at = time.time()


_breaker = _CircuitBreaker()


def create_payment_link(
    amount_inr: float,
    description: str,
    customer_email: str,
    simulate_failure: Optional[str] = None,
    max_retries: int = 2,
) -> PaymentLinkResult:
    """
    Creates a Razorpay test-mode payment link via the REST API directly.
    `simulate_failure`: "api_timeout" | "invalid_payload" | None
    """
    if _breaker.is_open():
        return PaymentLinkResult(success=False, error="Circuit breaker open: too many recent Razorpay failures, pausing calls.")

    if simulate_failure == "invalid_payload":
        # Deliberately reject a bad payload BEFORE it reaches the network call.
        try:
            if amount_inr <= 0:
                raise InvalidPayloadError("amount_inr must be positive")
            raise InvalidPayloadError("Simulated invalid payload: missing required field 'currency'")
        except InvalidPayloadError as e:
            return PaymentLinkResult(success=False, error=f"Invalid payload rejected before send: {e}")

    payload = {
        "amount": int(amount_inr * 100),  # paise
        "currency": "INR",
        "description": description[:255],
        "customer": {"email": customer_email},
        "notify": {"email": True, "sms": False},
        "reminder_enable": False,
    }

    attempt = 0
    last_error = None
    while attempt <= max_retries:
        attempt += 1
        try:
            if simulate_failure == "api_timeout":
                raise PaymentApiTimeoutError("Simulated Razorpay API timeout")

            resp = httpx.post(
                f"{RAZORPAY_API_BASE}/payment_links",
                json=payload,
                auth=(settings.razorpay_key_id, settings.razorpay_key_secret),
                timeout=10.0,
            )
            resp.raise_for_status()
            data = resp.json()
            _breaker.record_success()
            return PaymentLinkResult(
                success=True,
                payment_link_id=data.get("id"),
                payment_link_url=data.get("short_url"),
            )
        except Exception as e:
            last_error = str(e)
            _breaker.record_failure()
            if attempt <= max_retries:
                time.sleep(0.5 * attempt)  # simple linear backoff
                continue
            break

    return PaymentLinkResult(success=False, error=f"Failed after {attempt} attempt(s): {last_error}")
