import cv2

from ml.face_engine import FaceEngine
from backend.database import SessionLocal
from backend.student_service import (
    get_student_by_roll_number,
    register_student
)


REQUIRED_SAMPLES = 15


def capture_embeddings(engine):

    camera = cv2.VideoCapture(0)

    if not camera.isOpened():
        raise RuntimeError("Unable to access webcam")

    embeddings = []

    try:
        while len(embeddings) < REQUIRED_SAMPLES:

            success, frame = camera.read()

            if not success:
                raise RuntimeError("Failed to capture frame")

            faces = engine.detect_faces(frame)

            for face in faces:

                x1, y1, x2, y2 = face.bbox.astype(int)

                cv2.rectangle(
                    frame,
                    (x1, y1),
                    (x2, y2),
                    (0, 255, 0),
                    2
                )

            cv2.putText(
                frame,
                f"Captured: {len(embeddings)}/{REQUIRED_SAMPLES}",
                (10, 30),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8,
                (0, 255, 0),
                2
            )

            cv2.putText(
                frame,
                "S: Capture | Q: Cancel",
                (10, 65),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (0, 255, 255),
                2
            )

            cv2.imshow("Student Registration", frame)

            key = cv2.waitKey(1) & 0xFF

            if key == ord("s"):

                if len(faces) != 1:
                    print("Exactly one face is required")
                    continue

                embedding = engine.get_embedding(faces[0])

                embeddings.append(embedding)

                print(
                    f"Captured {len(embeddings)}/{REQUIRED_SAMPLES}"
                )

            elif key == ord("q"):

                print("Registration cancelled")
                return None

    finally:
        camera.release()
        cv2.destroyAllWindows()

    return embeddings


def main():

    print("\n--- Student Registration ---\n")

    name = input("Enter student name: ").strip()

    roll_number = input("Enter roll number: ").strip()

    if not name or not roll_number:
        print("Name and roll number are required")
        return

    if len(name) > 100 or len(roll_number) > 30:
        print("Name or roll number exceeds allowed length")
        return

    # Check for duplicate roll number
    with SessionLocal() as db:

        existing_student = get_student_by_roll_number(
            db, roll_number
        )

        if existing_student:
            print("Student already registered")
            return

    print("\nLoading face recognition model...")

    engine = FaceEngine()

    print("Press S to capture and Q to cancel")

    embeddings = capture_embeddings(engine)

    if embeddings is None:
        return

    # Generate representative embedding
    final_embedding = engine.generate_mean_embedding(
        embeddings
    )

    print("\nRepresentative embedding generated")

    # Save student and embedding
    with SessionLocal() as db:

        student_id = register_student(
            db=db,
            name=name,
            roll_number=roll_number,
            embedding=final_embedding
        )

    print("\n--- Registration Successful ---")
    print("Student ID:", student_id)
    print("Name:", name)
    print("Roll Number:", roll_number)
    print("Embedding Shape:", final_embedding.shape)


if __name__ == "__main__":
    main()