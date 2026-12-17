from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    ForeignKey,
    CheckConstraint,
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