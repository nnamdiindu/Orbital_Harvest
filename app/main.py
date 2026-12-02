from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(
    title="Orbital Harvest Backend API",
    description="This is the backend API for the Orbital Harvest project. It provides endpoints for managing and retrieving data related to orbital harvesting operations.",
    version="1.0.0",
)

@app.get("/api")
async def home():
    return {
        "message": "Welcome to the Orbital Harvest Backend API!",
        "status": "API is running successfully.",
    }

@app.get("/api/dashboard")
async def dashboard():
    return {
        "message": "This is the dashboard endpoint.",
        "status": "Dashboard data will be available here.",
    }

# Shared assets (css/js/img) live under /static.
class RevalidatingStaticFiles(StaticFiles):
    # Without Cache-Control, browsers heuristically cache css/js and keep showing stale styles after edits.
    # "no-cache" makes them revalidate via ETag on every load (unchanged files still return a cheap 304).
    async def get_response(self, path, scope):
        response = await super().get_response(path, scope)
        response.headers["Cache-Control"] = "no-cache"
        return response


app.mount("/static", RevalidatingStaticFiles(directory=BASE_DIR / "static"), name="static")

PAGES_DIR = BASE_DIR / "templates"

# Page slugs per section, matching the files in app/templates/<section>/<slug>.html
SECTIONS = {
    "onboarding": ["step-1", "step-2", "step-3", "step-4", "step-5"],
    "farmer": ["overview", "my-farm", "my-products", "marketplace", "orders", "deliveries"],
    "buyer": ["overview", "marketplace", "my-orders", "farmers", "deliveries"],
    "transporter": ["overview", "delivery-requests", "active-deliveries", "vehicles", "earnings"],
    "admin": [
        "overview", "user-management", "farmer-management", "buyer-management",
        "transporter-management", "product-listings", "payments", "deliveries",
    ],
}


templates = Jinja2Templates(directory=PAGES_DIR)


def page_response(request: Request, relative_path: str):
    # Pages are Jinja templates so they can extend a section's base layout.
    if not (PAGES_DIR / relative_path).is_file():
        raise HTTPException(status_code=404, detail="This page has not been built yet.")
    return templates.TemplateResponse(request, relative_path)


@app.get("/", include_in_schema=False)
async def landing_page(request: Request):
    return page_response(request, "index.html")


def register_page(section: str, slug: str) -> None:
    # Each page is reachable at /section/slug and /section/slug.html (used by the sidebar links).
    async def serve(request: Request):
        return page_response(request, f"{section}/{slug}.html")

    for path in (f"/{section}/{slug}", f"/{section}/{slug}.html"):
        app.add_api_route(path, serve, methods=["GET"], include_in_schema=False)


for section, slugs in SECTIONS.items():
    for slug in slugs:
        register_page(section, slug)
