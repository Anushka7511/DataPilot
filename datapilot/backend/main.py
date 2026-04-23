"""
DataPilot – AutoML Platform
FastAPI application entry point
"""
import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from api.routes import dataset, automl, results, workflow
from utils.config import settings

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("datapilot")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure all data directories exist at startup
    for d in [
        settings.UPLOAD_DIR,
        settings.OUTPUT_DIR,
        settings.WORKFLOW_DIR,
        settings.VIZ_DIR,
    ]:
        os.makedirs(d, exist_ok=True)
        logger.info(f"Directory ready: {d}")

    logger.info("DataPilot started. All directories initialised.")
    logger.info(f"  UPLOAD_DIR  : {settings.UPLOAD_DIR}")
    logger.info(f"  OUTPUT_DIR  : {settings.OUTPUT_DIR}")
    logger.info(f"  WORKFLOW_DIR: {settings.WORKFLOW_DIR}")
    yield
    logger.info("DataPilot shutting down.")


app = FastAPI(
    title="DataPilot AutoML Platform",
    description="Upload a dataset → get a full ML pipeline + Orange3 workflow.",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow all origins so frontend (on any port/domain) can reach the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve generated visualisation PNGs as static files
# Guard: directory must exist before mounting (created in lifespan above)
os.makedirs(settings.OUTPUT_DIR, exist_ok=True)
app.mount("/static", StaticFiles(directory=settings.OUTPUT_DIR), name="static")

app.include_router(dataset.router,  prefix="/api", tags=["Dataset"])
app.include_router(automl.router,   prefix="/api", tags=["AutoML"])
app.include_router(results.router,  prefix="/api", tags=["Results"])
app.include_router(workflow.router, prefix="/api", tags=["Workflow"])


@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "healthy",
        "service": "DataPilot AutoML Platform",
        "upload_dir": settings.UPLOAD_DIR,
        "upload_dir_exists": os.path.isdir(settings.UPLOAD_DIR),
    }
