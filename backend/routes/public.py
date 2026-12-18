from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from backend.dependencies import get_db
from backend.student_service import get_student_by_roll_number
from backend.report_service import get_student_report
from backend.security import verify_student_code


router = APIRouter(
    prefix="/api/public",
    tags=["Student Portal"]
)


class AttendanceLookup(BaseModel):

    roll_number: str = Field(min_length=1, max_length=30)

    access_code: str = Field(
        pattern=r"^[a-fA-F0-9]{12}$"
    )


@router.post("/attendance")
def check_attendance(
    data: AttendanceLookup,
    response: Response,
    db: Session = Depends(get_db)
):

    student = get_student_by_roll_number(
        db,
        data.roll_number
    )

    if not student or not verify_student_code(
        student.id,
        data.access_code
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid roll number or access code"
        )

    response.headers["Cache-Control"] = "no-store"

    return get_student_report(
        db,
        student.roll_number
    )