from backend.database import SessionLocal
from backend.report_service import get_student_report


def main():

    roll_number = input("Enter roll number: ").strip()

    try:
        with SessionLocal() as db:

            report = get_student_report(db, roll_number)

        print("\n--- Student Attendance Report ---\n")

        print("Name:", report["name"])
        print("Roll Number:", report["roll_number"])

        print("\n--- Subject Wise Attendance ---\n")

        for subject in report["subjects"]:

            percentage = subject["percentage"]

            percentage_text = (
                f"{percentage:.2f}%"
                if percentage is not None
                else "No classes"
            )

            print(
                f"{subject['subject_name']} | "
                f"Total: {subject['total_classes']} | "
                f"Present: {subject['present']} | "
                f"Absent: {subject['absent']} | "
                f"Attendance: {percentage_text}"
            )

        print("\n--- Overall Attendance ---\n")

        print("Total Classes:", report["total_classes"])
        print("Present:", report["total_present"])
        print("Absent:", report["total_absent"])

        overall = report["overall_percentage"]

        print(
            "Percentage:",
            f"{overall:.2f}%"
            if overall is not None
            else "No classes"
        )

        print("\n--- Attendance History ---\n")

        for record in report["history"]:

            print(
                record["date"],
                record["subject"],
                record["status"]
            )

    except ValueError as error:
        print(error)


if __name__ == "__main__":
    main()