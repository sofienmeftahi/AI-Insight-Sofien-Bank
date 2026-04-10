from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api import analytics_router, auth_router, chat_router, health_router

app = FastAPI(title="Logistics Autonomous Analytics Agent")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(chat_router)
app.include_router(analytics_router)
app.include_router(auth_router)
