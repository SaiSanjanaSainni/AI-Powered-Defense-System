import sys
import os
# Add the project root to the Python path so it can find the 'backend' and 'ai_module' folders
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from backend.app.api import surveillance, incidents, alerts, auth

app = FastAPI(
    title="AI-Powered Defense System API",
    description="API for surveillance, alerting, and incident reporting.",
    version="1.0.0"
)

# Configure CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to the frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
app.include_router(surveillance.router, prefix="/surveillance", tags=["Surveillance"])
app.include_router(incidents.router, prefix="/api/incidents", tags=["Incidents"])
app.include_router(alerts.router, prefix="/api/alerts", tags=["Alerts"])

# Serve static files
app.mount("/uploads", StaticFiles(directory=os.path.abspath(os.path.join(os.path.dirname(__file__), "../../uploads"))), name="uploads")
app.mount("/reports", StaticFiles(directory=os.path.abspath(os.path.join(os.path.dirname(__file__), "../../generated_reports"))), name="reports")

@app.get("/")
async def root():
    return {"message": "AI-Powered Defense System API is running"}

if __name__ == "__main__":
    import uvicorn
    # Using the absolute module path since we fixed sys.path above
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
