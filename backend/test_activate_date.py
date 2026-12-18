from datetime import date
from getpass import getpass

from backend.database import SessionLocal
from backend.teacher_service import authenticate_teacher
from backend.attendance_service import activate_date


def main():

    print("\n--- Activate Attendance Date ---\n")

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

            date_input = input(
                "Enter date (YYYY-MM-DD): "
            ).strip()

            attendance_date = date.fromisoformat(date_input)

            date_id = activate_date(
                db=db,
                attendance_date=attendance_date,
                teacher_id=teacher.id
            )

            print("\nDate activated successfully!")
            print("Date ID:", date_id)
            print("Date:", attendance_date)
            print("6 subject sessions created")

    except ValueError as error:
        print(error)


if __name__ == "__main__":
    main()