from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.dependencies import get_db, get_current_teacher
from backend.models import Teacher
from backend.teacher_service import authenticate_teacher
from backend.security import create_access_token

from backend.schemas.auth import (
    LoginRequest,
    LoginResponse,
    TeacherResponse
)


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


@router.post("/login", response_model=LoginResponse)
def login(
    data: LoginRequest,
    db: Session = Depends(get_db)
):

    teacher = authenticate_teacher(
        db,
        data.email,
        data.password
    )

    if not teacher:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    token = create_access_token(teacher.id)

    return {
        "access_token": token,
        "token_type": "bearer",
        "teacher": {
            "id": teacher.id,
            "name": teacher.name,
            "email": teacher.email
        }
    }


@router.get("/me", response_model=TeacherResponse)
def get_profile(
    teacher: Teacher = Depends(get_current_teacher)
):

    return {
        "id": teacher.id,
        "name": teacher.name,
        "email": teacher.email
    }