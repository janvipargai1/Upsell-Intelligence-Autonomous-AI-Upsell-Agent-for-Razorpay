"""
Finds complementary products using semantic similarity (embeddings),
NOT by asking an LLM to guess. This is the "smart use of AI, and knowing
when not to use AI" argument: matching a catalog is a search problem,
not a reasoning problem, so a cheap deterministic embedding search beats
an expensive/unpredictable LLM call here.

Falls back to a simple keyword/category match if sentence-transformers
isn't installed or a model can't be downloaded (e.g. no internet in a
demo environment) -- so the pipeline never hard-fails just because of this.
"""
import json
from typing import List, Optional

import numpy as np
from sqlalchemy.orm import Session

from app.models import Product

_model = None
_model_load_attempted = False


def _get_model():
    global _model, _model_load_attempted
    if _model is not None or _model_load_attempted:
        return _model
    _model_load_attempted = True
    try:
        from sentence_transformers import SentenceTransformer
        _model = SentenceTransformer("all-MiniLM-L6-v2")
    except Exception:
        _model = None
    return _model


def embed_text(text: str) -> Optional[List[float]]:
    model = _get_model()
    if model is None:
        return None
    vec = model.encode(text, normalize_embeddings=True)
    return vec.tolist()


def embed_and_store_product(db: Session, product: Product) -> None:
    text = f"{product.name}. Category: {product.category}. {product.description}"
    vec = embed_text(text)
    if vec is not None:
        product.embedding = json.dumps(vec)
        db.add(product)
        db.commit()


def _cosine(a: np.ndarray, b: np.ndarray) -> float:
    denom = (np.linalg.norm(a) * np.linalg.norm(b))
    if denom == 0:
        return 0.0
    return float(np.dot(a, b) / denom)


def find_complementary_products(db: Session, source_product: Product, top_k: int = 1) -> List[Product]:
    """Returns up to top_k products (excluding the source product itself)
    that are semantically closest to the source product -- used as
    cross-sell/upsell candidates."""
    candidates = db.query(Product).filter(Product.id != source_product.id).all()
    if not candidates:
        return []

    if source_product.embedding:
        src_vec = np.array(json.loads(source_product.embedding))
        scored = []
        for p in candidates:
            if not p.embedding:
                continue
            p_vec = np.array(json.loads(p.embedding))
            scored.append((p, _cosine(src_vec, p_vec)))
        if scored:
            scored.sort(key=lambda x: x[1], reverse=True)
            return [p for p, _ in scored[:top_k]]

    # Fallback: same category, cheapest first (deterministic, explainable,
    # no model required -- this is the "graceful degradation" path).
    same_category = [p for p in candidates if p.category == source_product.category]
    pool = same_category if same_category else candidates
    pool.sort(key=lambda p: p.price_inr)
    return pool[:top_k]
