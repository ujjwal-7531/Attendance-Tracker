import cv2

from getpass import getpass
from sqlalchemy import select

from backend.database import SessionLocal
from backend.models import AttendanceSession, AttendanceRecord
from backend.teacher_service import authenticate_teacher
from backend.student_service import get_registered_students

from backend.attendance_service import (
    mark_present,
    finalize_session
)

from ml.face_engine import FaceEngine
from ml.recognition_tracker import RecognitionTracker


THRESHOLD = 0.60
REQUIRED_FRAMES = 5


def main():

    email = input("Teacher email: ").strip()
    password = getpass("Password: ")

    with SessionLocal() as db:

        teacher = authenticate_teacher(db, email, password)

        if not teacher:
            print("Invalid credentials")
            return

        teacher_id = teacher.id

        session_id = int(input("Enter session ID: "))

        session = db.get(AttendanceSession, session_id)

        if not session or session.status != "IN_PROGRESS":
            print("Session is not active")
            return

        if session.teacher_id != teacher_id:
            print("Unauthorized teacher")
            return

        students, embeddings = get_registered_students(db)

        present_ids = set(
            db.scalars(
                select(AttendanceRecord.student_id).where(
                    AttendanceRecord.session_id == session_id,
                    AttendanceRecord.status == "PRESENT"
                )
            ).all()
        )

    if not students:
        print("No registered students")
        return

    engine = FaceEngine()

    tracker = RecognitionTracker(
        required_frames=REQUIRED_FRAMES
    )

    camera = cv2.VideoCapture(0)

    if not camera.isOpened():
        raise RuntimeError("Unable to access webcam")

    finish = False

    try:
        while True:

            success, frame = camera.read()

            if not success:
                print("Camera disconnected")
                break

            faces = engine.detect_faces(frame)

            if len(faces) == 1:

                face = faces[0]

                x1, y1, x2, y2 = face.bbox.astype(int)

                embedding = engine.get_embedding(face)

                index, score = engine.identify_student(
                    embedding,
                    embeddings,
                    THRESHOLD
                )

                if index is not None:

                    student = students[index]
                    student_id = student["id"]

                    confirmed = tracker.update(student_id)

                    if student_id in present_ids:

                        label = f"{student['name']} | Present"
                        color = (0, 255, 0)

                    elif confirmed:

                        with SessionLocal() as db:

                            marked = mark_present(
                                db,
                                session_id,
                                student_id,
                                teacher_id
                            )

                        if marked:

                            present_ids.add(student_id)

                            print(
                                f"Marked Present: {student['name']}"
                            )

                            label = f"{student['name']} | Present"
                            color = (0, 255, 0)

                        else:

                            label = "Already recorded"
                            color = (0, 255, 255)

                    else:

                        label = (
                            f"Verifying "
                            f"{tracker.frame_count}/{REQUIRED_FRAMES}"
                        )

                        color = (0, 255, 255)

                else:

                    tracker.reset()
                    label = "Unknown"
                    color = (0, 0, 255)

                cv2.rectangle(
                    frame,
                    (x1, y1),
                    (x2, y2),
                    color,
                    2
                )

                cv2.putText(
                    frame,
                    label,
                    (max(0, x1), max(25, y1 - 10)),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.55,
                    color,
                    2
                )

            else:

                tracker.reset()

                message = (
                    "Multiple faces detected"
                    if len(faces) > 1
                    else "No face detected"
                )

                cv2.putText(
                    frame,
                    message,
                    (10, 75),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (0, 165, 255),
                    2
                )

            cv2.putText(
                frame,
                f"Present: {len(present_ids)}",
                (10, 30),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8,
                (0, 255, 0),
                2
            )

            cv2.putText(
                frame,
                "F: Finish | Q: Pause",
                (10, frame.shape[0] - 15),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

            cv2.imshow("Live Attendance", frame)

            key = cv2.waitKey(1) & 0xFF

            if key == ord("f"):
                finish = True
                break

            elif key == ord("q"):
                break

    finally:
        camera.release()
        cv2.destroyAllWindows()

    if finish:

        print("\n--- Attendance Review ---")

        for student in students:

            status = (
                "PRESENT"
                if student["id"] in present_ids
                else "Unconfirmed"
            )

            print(student["name"], "-", status)

        answer = input(
            "\nFinalize attendance? (yes/no): "
        ).strip().lower()

        if answer == "yes":

            with SessionLocal() as db:

                result = finalize_session(
                    db,
                    session_id,
                    teacher_id
                )

            print("\nAttendance finalized successfully!")
            print("Total:", result["total"])
            print("Present:", result["present"])
            print("Absent:", result["absent"])

            return

    print("Session paused. Progress saved.")


if __name__ == "__main__":
    main()