# Razorpay Autonomous Upsell Agent (Track 01)

An AI agent that watches cart events, finds a genuinely complementary
product using semantic search (not LLM guessing), writes an explainable
offer + customer-facing copy with an LLM, and only lets a **deterministic,
auditable rules engine** decide whether a Razorpay test-mode payment link
actually gets created. Anything risky waits for a human to click approve.

## Why it's built this way (for the judging panel)

| Requirement          | How this project meets it |
|-----------------------|----------------------------|
| Safety & Control       | `policy_engine.py` is the only gate to `razorpay_client.py`. Discount %, daily budget cap, offer frequency, and an approval threshold are all enforced in plain deterministic code -- never by the LLM. |
| Audit Trail            | Every step (`TRIGGER_RECEIVED`, `PRODUCT_MATCHED`, `LLM_REASONING`, `POLICY_DECISION`, `PAYMENT_ATTEMPT`, `PAYMENT_SUCCEEDED`/`FAILED`, `HUMAN_DECISION`) is written to `audit_logs`. `GET /audit-log` returns the full trail. |
| Failure Handling       | `simulate_failure` on the trigger endpoint deliberately causes an API timeout, an invalid payload, or (by lowering the budget cap) a budget-cap block -- all handled gracefully, logged, and never crash the app. |
| AI Judgment            | Product matching uses embeddings (a search problem), not an LLM. The LLM is only used for reasoning/copy -- explicitly kept out of the money-movement decision. |

## Setup

```bash
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # fill in your Razorpay TEST MODE keys
uvicorn app.main:app --reload
```

Then seed sample data:

```bash
python seed_data.py
```

Open http://127.0.0.1:8000/docs for interactive API docs.

**Note:** if you don't set `ANTHROPIC_API_KEY`, the LLM step falls back to
a template-based mock automatically -- the whole pipeline still runs end
to end. Same idea for Razorpay: if your test keys are placeholders, payment
link creation will fail gracefully and get logged as `PAYMENT_FAILED`
instead of crashing, which is itself a good failure-handling demo moment.

## Demo script (5 minutes)

1. `POST /trigger/cart-event` with a small offer amount -> watch it
   **auto-approve** and create a real Razorpay test payment link.
2. Seed/trigger a scenario where `offer_amount_inr` exceeds
   `HUMAN_APPROVAL_THRESHOLD_INR` (default 500) -> it lands in
   `GET /approvals/pending` instead of executing automatically.
3. `POST /approvals/{offer_id}/decide` with `{"approve": true}` -> now it
   executes the payment.
4. Trigger again with `"simulate_failure": "api_timeout"` -> show it
   retries, fails gracefully, and logs `PAYMENT_FAILED` without crashing.
5. Trigger again with `"simulate_failure": "invalid_payload"` -> show the
   payload gets rejected before it ever reaches the network call.
6. Lower `DAILY_BUDGET_CAP_INR` in `.env` to something tiny, restart, and
   trigger again -> show the agent **refuses** and explains why, in
   `GET /audit-log`.
7. Pull up `GET /audit-log` and walk the whole story top to bottom.

## API endpoints (this is the contract to hand to v0.dev / your frontend)

- `POST /trigger/cart-event` -> `{customer_id, product_id, quantity, simulate_failure?}` returns an `Offer`
- `GET /approvals/pending` -> list of `Offer` with `status == "pending_approval"`
- `POST /approvals/{offer_id}/decide` -> `{approve: bool, note?: string}` returns updated `Offer`
- `GET /audit-log?limit=100&event_type=&status=` -> list of audit entries
- `GET /catalog` -> list of products
- `POST /catalog` -> add a product `{name, category, price_inr, description}`
- `POST /customers` -> add a customer `{name, email}`

### `Offer` JSON shape (use this to prompt v0.dev for the dashboard)

```json
{
  "id": 1,
  "customer_id": 1,
  "recommended_product_id": 2,
  "recommended_product_name": "Earbuds Charging Case",
  "discount_percent": 12.5,
  "offer_amount_inr": 436.63,
  "llm_reasoning": "Customers who buy Wireless Earbuds frequently pair it with...",
  "offer_copy": "Since you're getting the Wireless Earbuds, add the Earbuds Charging Case and save 12%!",
  "policy_decision": "auto_approve",
  "policy_reason": "Within budget, within discount limit...",
  "status": "completed",
  "requires_approval": false,
  "razorpay_payment_link_url": "https://rzp.io/i/abc123",
  "created_at": "2026-08-29T10:15:00",
  "decided_at": null
}
```

### `AuditLog` JSON shape

```json
{
  "id": 14,
  "timestamp": "2026-08-29T10:15:01",
  "event_type": "POLICY_DECISION",
  "actor": "agent",
  "offer_id": 1,
  "status": "info",
  "details": "AUTO_APPROVE: Within budget, within discount limit..."
}
```

## Suggested dashboard screens (for v0.dev)

1. **Live activity feed** -- polls `GET /audit-log`, shown as a timeline (icon per `event_type`, color per `status`).
2. **Pending approvals** -- `GET /approvals/pending` as cards, each with an Approve/Reject button calling `POST /approvals/{id}/decide`.
3. **Offer history table** -- all offers with status badges (auto_approved, completed, failed, rejected, budget_blocked).
4. **Budget/limits panel** -- shows the configured caps from `.env` so judges can see the guardrails at a glance.

## Project structure

```
razorpay_agent/
  app/
    main.py            # FastAPI app + CORS + router registration
    config.py           # all policy limits live here
    database.py
    models.py            # SQLAlchemy tables (Product, Customer, CartEvent, Offer, AuditLog, BudgetTracker)
    schemas.py            # Pydantic request/response contracts
    product_matcher.py     # embedding-based complementary-product search
    llm_service.py          # reasoning + offer copy (LLM), with mock fallback
    policy_engine.py         # deterministic rules -- the safety gate
    razorpay_client.py        # test-mode payment links, retry + circuit breaker
    audit.py                   # single audit-log writer
    routes/
      agent.py                  # POST /trigger/cart-event (the pipeline)
      approvals.py                # human-in-the-loop endpoints
      audit.py                     # GET /audit-log
      catalog.py                    # products + customers CRUD
  seed_data.py
  requirements.txt
  .env.example
```
