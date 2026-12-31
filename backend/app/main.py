from fastapi import FastAPI

from app.routes_weights import router as weights_router

app = FastAPI(title="Weight Tracker API", version="0.1.0")
app.include_router(weights_router)


@app.get("/health")
def health_check():
    return {"status": "ok"}

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)