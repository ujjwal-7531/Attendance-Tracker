from getpass import getpass

from backend.database import SessionLocal
from backend.teacher_service import authenticate_teacher
from backend.attendance_service import start_session


def main():

    print("\n--- Start Attendance Session ---\n")

    email = input("Teacher email: ").strip()
    password = getpass("Password: ")

    try:
        with SessionLocal() as db:

            teacher = authenticate_teacher(
                db, email, password
            )

            if not teacher:
                print("Invalid credentials")
                return

            print(f"Welcome, {teacher.name}")

            session_id = int(input("Enter session ID: "))

            start_session(
                db=db,
                session_id=session_id,
                teacher_id=teacher.id
            )

            print("Attendance session started successfully!")

    except ValueError as error:
        print(error)


if __name__ == "__main__":
    main()