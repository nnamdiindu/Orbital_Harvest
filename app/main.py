from fastapi import FastAPI

app = FastAPI(
    title="Orbital Harvest Backend API",
    description="This is the backend API for the Orbital Harvest project. It provides endpoints for managing and retrieving data related to orbital harvesting operations.",
    version="1.0.0",    
)

@app.get("/")
async def home():
    return {
        "message": "Welcome to the Orbital Harvest Backend API!",
        "status": "API is running successfully.",
    }