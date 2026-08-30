"""
Central configuration for the agent.
All tunable "policy" values (budget cap, discount limit, offer frequency)
live here so the rules engine has one obvious place to be audited/changed.
"""
import os
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "Razorpay Autonomous Upsell Agent"

    database_url: str = os.getenv("DATABASE_URL", "sqlite:///./agent.db")

    razorpay_key_id: str = os.getenv("RAZORPAY_KEY_ID", "rzp_test_placeholder")
    razorpay_key_secret: str = os.getenv("RAZORPAY_KEY_SECRET", "test_secret_placeholder")

    anthropic_api_key: str = os.getenv("ANTHROPIC_API_KEY", "")

    # ---- Policy engine bounds (this is "the bar": bounded + explainable) ----
    daily_budget_cap_inr: float = float(os.getenv("DAILY_BUDGET_CAP_INR", "10000"))
    max_discount_percent: float = float(os.getenv("MAX_DISCOUNT_PERCENT", "20"))
    max_offers_per_customer_per_day: int = int(os.getenv("MAX_OFFERS_PER_CUSTOMER_PER_DAY", "3"))
    # Any single offer above this amount always needs a human to click approve,
    # even if it's within the daily budget cap.
    human_approval_threshold_inr: float = float(os.getenv("HUMAN_APPROVAL_THRESHOLD_INR", "1000"))

    class Config:
        env_file = ".env"


settings = Settings()
