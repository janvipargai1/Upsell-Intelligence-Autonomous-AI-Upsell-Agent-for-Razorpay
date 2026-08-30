from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app.config import settings
from app.routes import agent, approvals, audit, catalog

Base.metadata.create_all(bind=engine)

app = FastAPI(title=settings.app_name)

# Wide open for hackathon-demo purposes (v0.dev preview, localhost frontend, etc).
# Lock this down to your real frontend origin before shipping anywhere real.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(agent.router)
app.include_router(approvals.router)
app.include_router(audit.router)
app.include_router(catalog.router)


@app.get("/")
def root():
    return {
        "status": "ok",
        "app": settings.app_name,
        "docs": "/docs",
    }


@app.get("/health")
def health():
    return {"status": "healthy"}
