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

import os
import secrets

from fastapi import Request
from sqlalchemy.exc import IntegrityError

from backend.limiter import limiter
from backend.schemas.auth import TeacherRegisterRequest
from backend.teacher_service import register_teacher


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
    
@router.post("/register", status_code=201)
@limiter.limit("5/minute")
def register(
    request: Request,
    data: TeacherRegisterRequest,
    db: Session = Depends(get_db)
):

    correct_code = os.getenv("TEACHER_REGISTRATION_CODE")

    if not correct_code:
        raise HTTPException(
            status_code=503,
            detail="Teacher registration is disabled"
        )

    if not secrets.compare_digest(
        data.registration_code.encode(),
        correct_code.encode()
    ):
        raise HTTPException(
            status_code=403,
            detail="Invalid registration code"
        )

    try:
        teacher_id = register_teacher(
            db=db,
            name=data.name,
            email=str(data.email),
            password=data.password
        )

        return {
            "message": "Teacher registered successfully",
            "teacher_id": teacher_id
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )