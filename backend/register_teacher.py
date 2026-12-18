from getpass import getpass

from backend.database import SessionLocal
from backend.teacher_service import register_teacher


def main():

    print("\n--- Teacher Registration ---\n")

    name = input("Enter name: ").strip()
    email = input("Enter email: ").strip()

    password = getpass("Enter password: ")
    confirm_password = getpass("Confirm password: ")

    if password != confirm_password:
        print("Passwords do not match")
        return

    try:
        with SessionLocal() as db:

            teacher_id = register_teacher(
                db=db,
                name=name,
                email=email,
                password=password
            )

        print("\nTeacher registered successfully!")
        print("Teacher ID:", teacher_id)
        print("Name:", name)
        print("Email:", email)

    except ValueError as error:
        print(error)


if __name__ == "__main__":
    main()