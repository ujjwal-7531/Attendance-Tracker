from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.models import Teacher
from backend.security import hash_password, verify_password


def get_teacher_by_email(db: Session, email: str):

    statement = select(Teacher).where(
        Teacher.email == email.strip().lower()
    )

    return db.scalars(statement).first()


def register_teacher(
    db: Session,
    name: str,
    email: str,
    password: str
):

    name = name.strip()
    email = email.strip().lower()

    if not name or not email or not password:
        raise ValueError("All fields are required")

    if len(password) < 8:
        raise ValueError("Password must contain at least 8 characters")

    try:
        if get_teacher_by_email(db, email):
            raise ValueError("Email already registered")

        teacher = Teacher(
            name=name,
            email=email,
            password_hash=hash_password(password)
        )

        db.add(teacher)
        db.flush()

        teacher_id = teacher.id

        db.commit()

        return teacher_id

    except Exception:
        db.rollback()
        raise


def authenticate_teacher(db: Session, email: str, password: str):

    teacher = get_teacher_by_email(db, email)

    if not teacher:
        return None

    if not verify_password(password, teacher.password_hash):
        return None

    return teacher