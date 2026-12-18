from datetime import date, datetime, timezone
from backend.models import Student, AttendanceRecord

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.models import (
    Teacher,
    Subject,
    AttendanceDate,
    AttendanceSession
)

def activate_date(
    db: Session,
    attendance_date: date,
    teacher_id: int
):

    try:
        teacher = db.get(Teacher, teacher_id)

        if not teacher:
            raise ValueError("Teacher not found")

        existing_date = db.scalar(
            select(AttendanceDate).where(
                AttendanceDate.date == attendance_date
            )
        )

        if existing_date:
            raise ValueError("Date already activated")

        subjects = db.scalars(
            select(Subject).order_by(Subject.id)
        ).all()

        if len(subjects) != 6:
            raise ValueError("Exactly six subjects are required")

        new_date = AttendanceDate(
            date=attendance_date,
            created_by=teacher_id
        )

        db.add(new_date)
        db.flush()

        date_id = new_date.id

        for subject in subjects:

            session = AttendanceSession(
                date_id=date_id,
                subject_id=subject.id,
                status="NOT_STARTED"
            )

            db.add(session)

        db.commit()

        return date_id

    except Exception:
        db.rollback()
        raise

def start_session(
    db: Session,
    session_id: int,
    teacher_id: int
):

    try:
        teacher = db.get(Teacher, teacher_id)

        if not teacher:
            raise ValueError("Teacher not found")

        statement = (
            select(AttendanceSession)
            .where(AttendanceSession.id == session_id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )

        session = db.scalar(statement)

        if not session:
            raise ValueError("Session not found")

        if session.status != "NOT_STARTED":
            raise ValueError(
                f"Session is already {session.status}"
            )

        session.teacher_id = teacher_id
        session.status = "IN_PROGRESS"
        session.started_at = datetime.now(timezone.utc)

        db.commit()

        return session_id

    except Exception:
        db.rollback()
        raise
    
def get_owned_session(db, session_id, teacher_id):

    statement = (
        select(AttendanceSession)
        .where(AttendanceSession.id == session_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )

    session = db.scalar(statement)

    if not session:
        raise ValueError("Session not found")

    if session.teacher_id != teacher_id:
        raise ValueError("Unauthorized teacher")

    return session


def mark_present(db, session_id, student_id, teacher_id):

    try:
        session = get_owned_session(
            db, session_id, teacher_id
        )

        if session.status != "IN_PROGRESS":
            raise ValueError("Session is not active")

        student = db.get(Student, student_id)

        if not student or student.created_at > session.started_at:
            raise ValueError("Student is not eligible")

        existing = db.scalar(
            select(AttendanceRecord).where(
                AttendanceRecord.session_id == session_id,
                AttendanceRecord.student_id == student_id
            )
        )

        if existing:
            db.rollback()
            return False

        record = AttendanceRecord(
            session_id=session_id,
            student_id=student_id,
            status="PRESENT",
            marking_method="FACE"
        )

        db.add(record)
        db.commit()

        return True

    except Exception:
        db.rollback()
        raise


def finalize_session(db, session_id, teacher_id):

    try:
        session = get_owned_session(
            db, session_id, teacher_id
        )

        if session.status != "IN_PROGRESS":
            raise ValueError("Session is not active")

        students = set(
            db.scalars(
                select(Student.id).where(
                    Student.created_at <= session.started_at
                )
            ).all()
        )

        records = db.scalars(
            select(AttendanceRecord).where(
                AttendanceRecord.session_id == session_id
            )
        ).all()

        recorded_ids = {
            record.student_id for record in records
        }

        missing_ids = students - recorded_ids

        for student_id in missing_ids:

            db.add(
                AttendanceRecord(
                    session_id=session_id,
                    student_id=student_id,
                    status="ABSENT",
                    marking_method="AUTOMATIC"
                )
            )

        present_count = sum(
            record.status == "PRESENT"
            for record in records
        )

        session.status = "COMPLETED"
        session.completed_at = datetime.now(timezone.utc)

        db.commit()

        return {
            "total": len(students),
            "present": present_count,
            "absent": len(students) - present_count
        }

    except Exception:
        db.rollback()
        raise


def update_attendance(
    db,
    session_id,
    student_id,
    teacher_id,
    status
):

    try:
        session = get_owned_session(
            db, session_id, teacher_id
        )

        if session.status not in ("IN_PROGRESS", "COMPLETED"):
            raise ValueError("Invalid session status")

        if status not in ("PRESENT", "ABSENT"):
            raise ValueError("Invalid attendance status")

        student = db.get(Student, student_id)

        if not student or student.created_at > session.started_at:
            raise ValueError("Student is not eligible")

        record = db.scalar(
            select(AttendanceRecord).where(
                AttendanceRecord.session_id == session_id,
                AttendanceRecord.student_id == student_id
            )
        )

        if record:
            record.status = status
            record.marking_method = "MANUAL"
            record.marked_at = datetime.now(timezone.utc)

        else:
            record = AttendanceRecord(
                session_id=session_id,
                student_id=student_id,
                status=status,
                marking_method="MANUAL"
            )

            db.add(record)

        db.commit()

        return True

    except Exception:
        db.rollback()
        raise