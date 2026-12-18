from sqlalchemy import select

from backend.database import SessionLocal
from backend.models import Subject


SUBJECTS = [
    "Cyber Security",
    "Advanced Data Mining",
    "Soft Computing",
    "IT in Agriculture System",
    "English for Competitive Exams",
    "Cryptography"
]


def seed_subjects():

    with SessionLocal() as db:

        try:

            existing_subjects = set(
                db.scalars(select(Subject.name)).all()
            )

            for subject_name in SUBJECTS:

                if subject_name in existing_subjects:
                    print(f"{subject_name} already exists")
                    continue

                subject = Subject(
                    name=subject_name
                )

                db.add(subject)

                print(f"Adding {subject_name}")

            db.commit()

            print("\nSubject seeding completed successfully!")

        except Exception:
            db.rollback()
            raise


if __name__ == "__main__":
    seed_subjects()