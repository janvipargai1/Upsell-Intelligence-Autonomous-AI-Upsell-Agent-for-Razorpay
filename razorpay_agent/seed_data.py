"""Run this once after starting the server to populate sample products +
a customer, so you can immediately fire a demo cart event.

    python seed_data.py
"""
from app.database import SessionLocal, Base, engine
from app.models import Product, Customer
from app.product_matcher import embed_and_store_product

Base.metadata.create_all(bind=engine)

SAMPLE_PRODUCTS = [
    ("Wireless Earbuds", "Audio", 1999, "Compact true-wireless earbuds with noise isolation."),
    ("Earbuds Charging Case", "Audio Accessories", 499, "Portable charging case compatible with most wireless earbuds."),
    ("Bluetooth Speaker", "Audio", 2499, "Portable speaker with 12-hour battery life."),
    ("Running Shoes", "Footwear", 3499, "Lightweight running shoes with cushioned sole."),
    ("Moisture-Wicking Socks (Pack of 3)", "Footwear Accessories", 399, "Breathable athletic socks."),
    ("Yoga Mat", "Fitness", 899, "Non-slip 6mm yoga mat."),
    ("Resistance Bands Set", "Fitness", 599, "Set of 5 resistance bands for home workouts."),
    ("Laptop Backpack", "Bags", 1799, "Water-resistant backpack with padded laptop compartment."),
    ("Laptop Sleeve", "Bags Accessories", 599, "Neoprene sleeve, fits up to 15-inch laptops."),
    ("Stainless Steel Water Bottle", "Lifestyle", 699, "Insulated bottle, keeps drinks cold for 24 hours."),
]

db = SessionLocal()
try:
    if db.query(Product).count() == 0:
        for name, category, price, desc in SAMPLE_PRODUCTS:
            p = Product(name=name, category=category, price_inr=price, description=desc)
            db.add(p)
        db.commit()
        for p in db.query(Product).all():
            embed_and_store_product(db, p)
        print(f"Seeded {len(SAMPLE_PRODUCTS)} products (with embeddings where available).")
    else:
        print("Products already exist, skipping product seed.")

    if db.query(Customer).count() == 0:
        c = Customer(name="Demo Customer", email="demo.customer@example.com")
        db.add(c)
        db.commit()
        print(f"Seeded demo customer with id={c.id}.")
    else:
        print("Customers already exist, skipping customer seed.")
finally:
    db.close()
