import cv2

from ml.face_engine import FaceEngine
from backend.database import SessionLocal
from backend.student_service import get_registered_students


RECOGNITION_THRESHOLD = 0.60


def main():

    # Retrieve registered students
    with SessionLocal() as db:

        students, embeddings = get_registered_students(db)

    if not students:
        print("No registered students found")
        return

    print(f"Loaded {len(students)} registered students")

    # Initialize recognition model
    engine = FaceEngine()

    # Initialize webcam
    camera = cv2.VideoCapture(0)

    if not camera.isOpened():
        raise RuntimeError("Unable to access webcam")

    print("Recognition started")
    print("Press Q to exit")

    try:
        while True:

            success, frame = camera.read()

            if not success:
                print("Failed to capture frame")
                break

            faces = engine.detect_faces(frame)

            if len(faces) == 1:

                face = faces[0]

                x1, y1, x2, y2 = face.bbox.astype(int)

                live_embedding = engine.get_embedding(face)

                index, score = engine.identify_student(
                    live_embedding,
                    embeddings,
                    RECOGNITION_THRESHOLD
                )

                if index is not None:

                    student = students[index]

                    label = (
                        f"{student['name']} | {score:.3f}"
                    )

                    color = (0, 255, 0)

                else:

                    label = (
                        f"Unknown | {score:.3f}"
                        if score is not None
                        else "Unknown"
                    )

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

            elif len(faces) > 1:

                cv2.putText(
                    frame,
                    "Multiple faces detected",
                    (20, 40),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.8,
                    (0, 165, 255),
                    2
                )

            else:

                cv2.putText(
                    frame,
                    "No face detected",
                    (20, 40),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.8,
                    (0, 255, 255),
                    2
                )

            cv2.putText(
                frame,
                "Q: Exit",
                (10, frame.shape[0] - 15),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

            cv2.imshow("Student Recognition", frame)

            if cv2.waitKey(1) & 0xFF == ord("q"):
                break

    finally:
        camera.release()
        cv2.destroyAllWindows()


if __name__ == "__main__":
    main()