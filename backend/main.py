from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.routes import (
    auth,
    students,
    attendance,
    recognition,
    public
)

from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from backend.limiter import limiter


app = FastAPI(
    title="Attendance Tracker API",
    description="AI-Based Attendance Management System",
    version="1.0.0"
)

app.state.limiter = limiter

app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


app.include_router(auth.router)
app.include_router(students.router)
app.include_router(attendance.router)
app.include_router(recognition.router)
app.include_router(public.router)


@app.get("/")
def root():

    return {
        "message": "Attendance Tracker API is running",
        "version": "1.0.0"
    }