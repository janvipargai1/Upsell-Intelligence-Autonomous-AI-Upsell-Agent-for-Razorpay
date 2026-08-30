"""
LLM is used ONLY to (a) explain the reasoning behind an offer in plain
language, and (b) write the customer-facing offer copy. It never decides
whether money moves -- that's the policy_engine's job. This split is what
lets every LLM output stay explainable and non-binding.

If no ANTHROPIC_API_KEY is set, falls back to a template-based mock so the
whole pipeline still runs end-to-end without any API key -- useful for a
demo/judging environment where you don't want a live-key dependency.
"""
from dataclasses import dataclass

from app.config import settings
from app.models import Product


@dataclass
class OfferNarrative:
    reasoning: str
    offer_copy: str


def _mock_narrative(source: Product, recommended: Product, discount_percent: float) -> OfferNarrative:
    reasoning = (
        f"Customers who buy '{source.name}' ({source.category}) frequently pair it with "
        f"'{recommended.name}' from the same or a related category. Offering a "
        f"{discount_percent:.0f}% discount on '{recommended.name}' is likely to increase "
        f"basket size without materially hurting margin."
    )
    offer_copy = (
        f"Since you're getting the {source.name}, add the {recommended.name} "
        f"and save {discount_percent:.0f}% -- limited-time offer!"
    )
    return OfferNarrative(reasoning=reasoning, offer_copy=offer_copy)


def generate_offer_narrative(source: Product, recommended: Product, discount_percent: float) -> OfferNarrative:
    if not settings.anthropic_api_key:
        return _mock_narrative(source, recommended, discount_percent)

    try:
        import anthropic
        client = anthropic.Anthropic(api_key=settings.anthropic_api_key)
        prompt = (
            "A customer is buying this product:\n"
            f"- {source.name} ({source.category}), INR {source.price_inr}\n\n"
            "We want to cross-sell this related product to them:\n"
            f"- {recommended.name} ({recommended.category}), INR {recommended.price_inr}\n\n"
            f"We are offering a {discount_percent:.0f}% discount on the recommended product.\n\n"
            "Respond with exactly two lines, no extra text:\n"
            "REASONING: <one sentence on why this pairing makes commercial sense>\n"
            "OFFER_COPY: <one short, friendly customer-facing message with the offer>"
        )
        resp = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=200,
            messages=[{"role": "user", "content": prompt}],
        )
        text = "".join(
            block.text for block in resp.content if getattr(block, "type", "") == "text"
        )
        reasoning, offer_copy = "", ""
        for line in text.splitlines():
            if line.startswith("REASONING:"):
                reasoning = line.replace("REASONING:", "").strip()
            elif line.startswith("OFFER_COPY:"):
                offer_copy = line.replace("OFFER_COPY:", "").strip()
        if reasoning and offer_copy:
            return OfferNarrative(reasoning=reasoning, offer_copy=offer_copy)
        # If parsing failed, fall through to mock so we never break the pipeline.
        return _mock_narrative(source, recommended, discount_percent)
    except Exception:
        # Any LLM/API failure degrades gracefully -- never crash the agent
        # loop just because the copywriting step failed.
        return _mock_narrative(source, recommended, discount_percent)
