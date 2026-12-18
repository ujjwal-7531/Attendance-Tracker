from sqlalchemy import (
    Column,
    Integer,
    String,
    Date,
    DateTime,
    ForeignKey,
    CheckConstraint,
    UniqueConstraint,
    func
)

from sqlalchemy.dialects.postgresql import ARRAY, REAL
from sqlalchemy.orm import relationship

from backend.database import Base


class Student(Base):

    __tablename__ = "students"

    id = Column(
        Integer,
        primary_key=True
    )

    roll_number = Column(
        String(30),
        unique=True,
        nullable=False
    )

    name = Column(
        String(100),
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    face_embedding = relationship(
        "FaceEmbedding",
        back_populates="student",
        uselist=False,
        cascade="all, delete-orphan"
    )


class FaceEmbedding(Base):

    __tablename__ = "face_embeddings"

    id = Column(
        Integer,
        primary_key=True
    )

    student_id = Column(
        Integer,
        ForeignKey("students.id", ondelete="CASCADE"),
        unique=True,
        nullable=False
    )

    embedding = Column(
        ARRAY(REAL),
        nullable=False
    )

    model_name = Column(
        String(50),
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    student = relationship(
        "Student",
        back_populates="face_embedding"
    )

    __table_args__ = (
        CheckConstraint(
            "array_ndims(embedding) = 1 AND cardinality(embedding) = 512",
            name="check_embedding_dimension"
        ),
    )
class Teacher(Base):

    __tablename__ = "teachers"

    id = Column(
        Integer,
        primary_key=True
    )

    name = Column(
        String(100),
        nullable=False
    )

    email = Column(
        String(255),
        unique=True,
        nullable=False
    )

    password_hash = Column(
        String(255),
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )


class Subject(Base):

    __tablename__ = "subjects"

    id = Column(
        Integer,
        primary_key=True
    )

    name = Column(
        String(100),
        unique=True,
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
class AttendanceDate(Base):

    __tablename__ = "attendance_dates"

    id = Column(
        Integer,
        primary_key=True
    )

    date = Column(
        Date,
        unique=True,
        nullable=False
    )

    created_by = Column(
        Integer,
        ForeignKey("teachers.id"),
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
class AttendanceSession(Base):

    __tablename__ = "attendance_sessions"

    id = Column(
        Integer,
        primary_key=True
    )

    date_id = Column(
        Integer,
        ForeignKey("attendance_dates.id"),
        nullable=False
    )

    subject_id = Column(
        Integer,
        ForeignKey("subjects.id"),
        nullable=False
    )

    teacher_id = Column(
        Integer,
        ForeignKey("teachers.id"),
        nullable=True
    )

    status = Column(
        String(20),
        nullable=False,
        server_default="NOT_STARTED"
    )

    started_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    completed_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    __table_args__ = (

        UniqueConstraint(
            "date_id",
            "subject_id",
            name="unique_subject_per_date"
        ),

        CheckConstraint(
            "status IN "
            "('NOT_STARTED', 'IN_PROGRESS', "
            "'COMPLETED', 'CANCELLED')",
            name="valid_session_status"
        ),
    )
class AttendanceRecord(Base):

    __tablename__ = "attendance_records"

    id = Column(
        Integer,
        primary_key=True
    )

    session_id = Column(
        Integer,
        ForeignKey("attendance_sessions.id"),
        nullable=False
    )

    student_id = Column(
        Integer,
        ForeignKey("students.id"),
        nullable=False
    )

    status = Column(
        String(10),
        nullable=False
    )

    marking_method = Column(
        String(15),
        nullable=False
    )

    marked_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    __table_args__ = (

        UniqueConstraint(
            "session_id",
            "student_id",
            name="unique_student_per_session"
        ),

        CheckConstraint(
            "status IN ('PRESENT', 'ABSENT')",
            name="valid_attendance_status"
        ),

        CheckConstraint(
            "marking_method IN "
            "('FACE', 'MANUAL', 'AUTOMATIC')",
            name="valid_marking_method"
        ),
    )