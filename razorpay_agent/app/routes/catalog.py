from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Product, Customer
from app.schemas import ProductOut, ProductIn, CustomerIn
from app.product_matcher import embed_and_store_product

router = APIRouter(tags=["catalog"])


@router.get("/catalog", response_model=List[ProductOut])
def list_products(db: Session = Depends(get_db)):
    return db.query(Product).all()


@router.post("/catalog", response_model=ProductOut)
def add_product(payload: ProductIn, db: Session = Depends(get_db)):
    product = Product(**payload.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    embed_and_store_product(db, product)
    return product


@router.post("/customers")
def add_customer(payload: CustomerIn, db: Session = Depends(get_db)):
    customer = Customer(**payload.model_dump())
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return {"id": customer.id, "name": customer.name, "email": customer.email}


@router.get("/customers")
def list_customers(db: Session = Depends(get_db)):
    return [{"id": c.id, "name": c.name, "email": c.email} for c in db.query(Customer).all()]
