from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.models import (
    Student,
    Subject,
    AttendanceDate,
    AttendanceSession,
    AttendanceRecord
)


def get_student_report(db: Session, roll_number: str):

    student = db.scalar(
        select(Student).where(
            Student.roll_number == roll_number.strip()
        )
    )

    if not student:
        raise ValueError("Student not found")

    subjects = db.scalars(
        select(Subject).order_by(Subject.id)
    ).all()

    statement = (
        select(
            AttendanceSession.subject_id,
            AttendanceDate.date,
            AttendanceRecord.status
        )
        .select_from(AttendanceRecord)
        .join(
            AttendanceSession,
            AttendanceRecord.session_id == AttendanceSession.id
        )
        .join(
            AttendanceDate,
            AttendanceSession.date_id == AttendanceDate.id
        )
        .where(
            AttendanceRecord.student_id == student.id,
            AttendanceSession.status == "COMPLETED"
        )
        .order_by(
            AttendanceDate.date.desc(),
            AttendanceSession.subject_id
        )
    )

    records = db.execute(statement).all()

    subject_data = {}

    for subject in subjects:

        subject_data[subject.id] = {
            "subject_id": subject.id,
            "subject_name": subject.name,
            "total_classes": 0,
            "present": 0,
            "absent": 0,
            "percentage": None
        }

    history = []

    for subject_id, attendance_date, status in records:

        subject = subject_data[subject_id]

        subject["total_classes"] += 1

        if status == "PRESENT":
            subject["present"] += 1
        else:
            subject["absent"] += 1

        history.append({
            "date": attendance_date.isoformat(),
            "subject": subject["subject_name"],
            "status": status
        })

    total_classes = 0
    total_present = 0

    for subject in subject_data.values():

        total = subject["total_classes"]
        present = subject["present"]

        if total > 0:

            subject["percentage"] = round(
                (present / total) * 100, 2
            )

        total_classes += total
        total_present += present

    overall_percentage = (
        round((total_present / total_classes) * 100, 2)
        if total_classes > 0
        else None
    )

    return {
        "student_id": student.id,
        "name": student.name,
        "roll_number": student.roll_number,
        "total_classes": total_classes,
        "total_present": total_present,
        "total_absent": total_classes - total_present,
        "overall_percentage": overall_percentage,
        "subjects": list(subject_data.values()),
        "history": history
    }