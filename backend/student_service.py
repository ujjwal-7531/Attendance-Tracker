import numpy as np

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.models import Student, FaceEmbedding


def get_student_by_roll_number(db: Session, roll_number: str):

    statement = select(Student).where(
        Student.roll_number == roll_number.strip()
    )

    return db.scalars(statement).first()


def register_student(
    db: Session,
    name: str,
    roll_number: str,
    embedding: np.ndarray
):

    name = name.strip()
    roll_number = roll_number.strip()

    if not name or not roll_number:
        raise ValueError("Name and roll number are required")

    if len(name) > 100 or len(roll_number) > 30:
        raise ValueError("Name or roll number exceeds allowed length")

    embedding = np.asarray(embedding, dtype=np.float32)

    if embedding.shape != (512,):
        raise ValueError("Embedding must contain 512 values")

    if not np.isfinite(embedding).all():
        raise ValueError("Embedding contains invalid values")

    if not np.isclose(np.linalg.norm(embedding), 1.0, atol=1e-5):
        raise ValueError("Embedding must be normalized")

    try:
        existing_student = get_student_by_roll_number(
            db, roll_number
        )

        if existing_student:
            raise ValueError("Roll number already registered")

        # Create student record
        student = Student(
            name=name,
            roll_number=roll_number
        )

        db.add(student)

        # Obtain auto-generated student ID
        db.flush()

        student_id = student.id

        # Create embedding record
        face_embedding = FaceEmbedding(
            student_id=student_id,
            embedding=embedding.tolist(),
            model_name="buffalo_l"
        )

        db.add(face_embedding)

        # Save both records permanently
        db.commit()

        return student_id

    except Exception:
        db.rollback()
        raise
    
def get_registered_students(db: Session):

    statement = (
        select(
            Student.id,
            Student.name,
            Student.roll_number,
            FaceEmbedding.embedding
        )
        .join(
            FaceEmbedding,
            Student.id == FaceEmbedding.student_id
        )
        .where(FaceEmbedding.model_name == "buffalo_l")
        .order_by(Student.id)
    )

    records = db.execute(statement).all()

    students = []
    embeddings = []

    for student_id, name, roll_number, embedding in records:

        students.append({
            "id": student_id,
            "name": name,
            "roll_number": roll_number
        })

        embeddings.append(embedding)

    if not embeddings:
        return [], np.empty((0, 512), dtype=np.float32)

    embeddings = np.asarray(
        embeddings,
        dtype=np.float32
    )

    return students, embeddings