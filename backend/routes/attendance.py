from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from backend.dependencies import get_db, get_current_teacher

from backend.models import (
    Teacher,
    Student,
    Subject,
    AttendanceDate,
    AttendanceSession,
    AttendanceRecord
)

from backend.schemas.attendance import (
    DateRequest,
    AttendanceUpdate
)

from backend.attendance_service import (
    activate_date,
    start_session,
    finalize_session,
    update_attendance
)


router = APIRouter(
    prefix="/api/attendance",
    tags=["Attendance"]
)


# Retrieve all subjects
@router.get("/subjects")
def get_subjects(
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    subjects = db.scalars(
        select(Subject).order_by(Subject.id)
    ).all()

    return [
        {
            "id": subject.id,
            "name": subject.name
        }
        for subject in subjects
    ]


# Activate attendance date
@router.post("/dates", status_code=201)
def create_date(
    data: DateRequest,
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    try:
        date_id = activate_date(
            db,
            data.attendance_date,
            teacher.id
        )

        return {
            "message": "Date activated successfully",
            "date_id": date_id
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="Date already exists"
        )


# Retrieve all activated dates
@router.get("/dates")
def get_dates(
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    statement = (
        select(
            AttendanceDate.id,
            AttendanceDate.date,
            Teacher.name
        )
        .join(
            Teacher,
            AttendanceDate.created_by == Teacher.id
        )
        .order_by(AttendanceDate.date.desc())
    )

    records = db.execute(statement).all()

    return [
        {
            "id": date_id,
            "date": attendance_date,
            "created_by": teacher_name
        }
        for date_id, attendance_date, teacher_name in records
    ]


# Retrieve six subject sessions for a date
@router.get("/dates/{date_id}/sessions")
def get_sessions(
    date_id: int,
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    attendance_date = db.get(AttendanceDate, date_id)

    if not attendance_date:
        raise HTTPException(
            status_code=404,
            detail="Attendance date not found"
        )

    statement = (
        select(
            AttendanceSession,
            Subject.name,
            Teacher.name
        )
        .join(
            Subject,
            AttendanceSession.subject_id == Subject.id
        )
        .outerjoin(
            Teacher,
            AttendanceSession.teacher_id == Teacher.id
        )
        .where(AttendanceSession.date_id == date_id)
        .order_by(Subject.id)
    )

    records = db.execute(statement).all()

    return [
        {
            "session_id": session.id,
            "subject_id": session.subject_id,
            "subject_name": subject_name,
            "status": session.status,
            "teacher_id": session.teacher_id,
            "teacher_name": teacher_name,
            "started_at": session.started_at,
            "completed_at": session.completed_at
        }
        for session, subject_name, teacher_name in records
    ]


# Start attendance
@router.post("/sessions/{session_id}/start")
def begin_session(
    session_id: int,
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    try:
        start_session(db, session_id, teacher.id)

        return {
            "message": "Attendance started",
            "session_id": session_id
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# Retrieve attendance records and eligible students
@router.get("/sessions/{session_id}/records")
def get_session_records(
    session_id: int,
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    session = db.get(AttendanceSession, session_id)

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    if session.started_at is None:
        return []

    statement = (
        select(Student, AttendanceRecord)
        .outerjoin(
            AttendanceRecord,
            (AttendanceRecord.student_id == Student.id)
            & (AttendanceRecord.session_id == session_id)
        )
        .where(Student.created_at <= session.started_at)
        .order_by(Student.roll_number)
    )

    records = db.execute(statement).all()

    return [
        {
            "student_id": student.id,
            "name": student.name,
            "roll_number": student.roll_number,
            "status": record.status if record else "PENDING",
            "marking_method": (
                record.marking_method if record else None
            ),
            "marked_at": (
                record.marked_at if record else None
            )
        }
        for student, record in records
    ]


# Manually correct attendance
@router.patch("/sessions/{session_id}/records")
def correct_attendance(
    session_id: int,
    data: AttendanceUpdate,
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    try:
        update_attendance(
            db,
            session_id,
            data.student_id,
            teacher.id,
            data.status
        )

        return {
            "message": "Attendance updated successfully"
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


# Finalize attendance
@router.post("/sessions/{session_id}/finalize")
def complete_session(
    session_id: int,
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    try:
        result = finalize_session(
            db,
            session_id,
            teacher.id
        )

        return {
            "message": "Attendance finalized successfully",
            **result
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

@router.get("/history")
def attendance_history(
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    from sqlalchemy import func

    statement = (
        select(
            AttendanceSession.id.label("session_id"),
            AttendanceDate.date,
            Subject.name.label("subject_name"),
            Teacher.name.label("teacher_name"),
            AttendanceSession.started_at,
            AttendanceSession.completed_at,

            func.count(
                AttendanceRecord.id
            ).label("total"),

            func.count(
                AttendanceRecord.id
            ).filter(
                AttendanceRecord.status == "PRESENT"
            ).label("present"),

            func.count(
                AttendanceRecord.id
            ).filter(
                AttendanceRecord.status == "ABSENT"
            ).label("absent")
        )
        .select_from(AttendanceSession)
        .join(
            AttendanceDate,
            AttendanceSession.date_id == AttendanceDate.id
        )
        .join(
            Subject,
            AttendanceSession.subject_id == Subject.id
        )
        .join(
            Teacher,
            AttendanceSession.teacher_id == Teacher.id
        )
        .outerjoin(
            AttendanceRecord,
            AttendanceRecord.session_id == AttendanceSession.id
        )
        .where(
            AttendanceSession.status == "COMPLETED"
        )
        .group_by(
            AttendanceSession.id,
            AttendanceDate.date,
            Subject.name,
            Teacher.name,
            AttendanceSession.started_at,
            AttendanceSession.completed_at
        )
        .order_by(
            AttendanceDate.date.desc(),
            AttendanceSession.completed_at.desc()
        )
    )

    records = db.execute(statement).mappings().all()

    return [dict(record) for record in records]

@router.get("/sessions/{session_id}")
def get_session_details(
    session_id: int,
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    statement = (
        select(
            AttendanceSession,
            Subject.name,
            AttendanceDate.date,
            Teacher.name
        )
        .join(
            Subject,
            AttendanceSession.subject_id == Subject.id
        )
        .join(
            AttendanceDate,
            AttendanceSession.date_id == AttendanceDate.id
        )
        .outerjoin(
            Teacher,
            AttendanceSession.teacher_id == Teacher.id
        )
        .where(AttendanceSession.id == session_id)
    )

    result = db.execute(statement).first()

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    session, subject_name, attendance_date, teacher_name = result

    return {
        "session_id": session.id,
        "date_id": session.date_id,
        "date": attendance_date,
        "subject_name": subject_name,
        "teacher_id": session.teacher_id,
        "teacher_name": teacher_name,
        "status": session.status,
        "started_at": session.started_at,
        "completed_at": session.completed_at
    }