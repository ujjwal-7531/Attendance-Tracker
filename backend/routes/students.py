from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.database import SessionLocal
from backend.dependencies import get_db, get_current_teacher
from backend.models import Student, Teacher
from backend.report_service import get_student_report
from sqlalchemy.exc import IntegrityError
from backend.schemas.student import StudentUpdate

from fastapi import UploadFile, File, Form

from backend.models import FaceEmbedding
from backend.face_service import generate_student_embedding

from backend.security import generate_student_code

from backend.student_service import (
    register_student,
    get_student_by_roll_number
)

router = APIRouter(
    prefix="/api/students",
    tags=["Students"]
)


@router.get("/")
def get_students(
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    students = db.scalars(
        select(Student).order_by(Student.roll_number)
    ).all()

    return [
        {
            "id": student.id,
            "name": student.name,
            "roll_number": student.roll_number,
            "created_at": student.created_at
        }
        for student in students
    ]


@router.get("/{student_id}")
def get_student(
    student_id: int,
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    student = db.get(Student, student_id)

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    return {
        "id": student.id,
        "name": student.name,
        "roll_number": student.roll_number
    }


@router.get("/{student_id}/report")
def student_report(
    student_id: int,
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    student = db.get(Student, student_id)

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    return get_student_report(db, student.roll_number)

@router.put("/{student_id}")
def update_student(
    student_id: int,
    data: StudentUpdate,
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    student = db.get(Student, student_id)

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    existing_student = db.scalar(
        select(Student).where(
            Student.roll_number == data.roll_number,
            Student.id != student_id
        )
    )

    if existing_student:
        raise HTTPException(
            status_code=409,
            detail="Roll number already registered"
        )

    try:
        student.name = data.name
        student.roll_number = data.roll_number

        db.commit()
        db.refresh(student)

        return {
            "message": "Student updated successfully",
            "id": student.id,
            "name": student.name,
            "roll_number": student.roll_number
        }

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to update student details"
        )
        
@router.post("/register", status_code=201)
def create_student(
    name: str = Form(..., min_length=1, max_length=100),
    roll_number: str = Form(..., min_length=1, max_length=30),
    images: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    existing = get_student_by_roll_number(db, roll_number)

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Roll number already registered"
        )

    try:
        embedding = generate_student_embedding(images)

        student_id = register_student(
            db=db,
            name=name,
            roll_number=roll_number,
            embedding=embedding
        )

        return {
            "message": "Student registered successfully",
            "student_id": student_id,
            "name": name.strip(),
            "roll_number": roll_number.strip()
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
            detail="Student already exists"
        )
        
@router.put("/{student_id}/face")
def update_student_face(
    student_id: int,
    images: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    student = db.get(Student, student_id)

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    try:
        embedding = generate_student_embedding(images)

        face_record = db.scalar(
            select(FaceEmbedding).where(
                FaceEmbedding.student_id == student_id
            )
        )

        if face_record:

            face_record.embedding = embedding.tolist()
            face_record.model_name = "buffalo_l"

        else:

            face_record = FaceEmbedding(
                student_id=student_id,
                embedding=embedding.tolist(),
                model_name="buffalo_l"
            )

            db.add(face_record)

        db.commit()

        return {
            "message": "Facial embedding updated successfully",
            "student_id": student_id
        }

    except ValueError as error:
        db.rollback()

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to update facial embedding"
        )
        
@router.get("/{student_id}/access-code")
def get_access_code(
    student_id: int,
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    student = db.get(Student, student_id)

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    return {
        "student_id": student.id,
        "name": student.name,
        "roll_number": student.roll_number,
        "access_code": generate_student_code(student.id)
    }