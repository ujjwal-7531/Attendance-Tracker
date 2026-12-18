import cv2
import time

from ml.face_engine import FaceEngine
from ml.recognition_tracker import RecognitionTracker
from backend.database import SessionLocal
from backend.student_service import get_registered_students


THRESHOLD = 0.60
REQUIRED_FRAMES = 5


def main():

    print("\n--- Standalone Face Recognition Test ---\n")

    with SessionLocal() as db:
        students, embeddings = get_registered_students(db)

    if not students:
        print("No registered students found.")
        return

    print("Registered students:", len(students))
    print("Embedding matrix:", embeddings.shape)
    print("Recognition threshold:", THRESHOLD)

    print("\nLoading recognition model...")

    engine = FaceEngine()

    tracker = RecognitionTracker(
        required_frames=REQUIRED_FRAMES
    )

    camera = cv2.VideoCapture(0)

    if not camera.isOpened():
        raise RuntimeError("Unable to access webcam")

    print("\nRecognition started!")
    print("Press Q to exit.")
    print("Press R to reload registered students.")

    fps = 0
    previous_time = time.perf_counter()

    try:
        while True:

            success, frame = camera.read()

            if not success:
                print("Camera disconnected")
                break

            faces = engine.detect_faces(frame)

            current_time = time.perf_counter()

            elapsed = current_time - previous_time

            if elapsed > 0:
                fps = 0.9 * fps + 0.1 / elapsed

            previous_time = current_time

            if len(faces) == 1:

                face = faces[0]

                x1, y1, x2, y2 = face.bbox.astype(int)

                live_embedding = engine.get_embedding(face)

                index, score = engine.identify_student(
                    live_embedding,
                    embeddings,
                    THRESHOLD
                )

                if index is not None:

                    student = students[index]

                    confirmed = tracker.update(student["id"])

                    if confirmed:

                        color = (0, 255, 0)

                        label = student["name"]

                        roll_number = student["roll_number"]

                    else:

                        color = (0, 255, 255)

                        label = (
                            f"Verifying "
                            f"{tracker.frame_count}/{REQUIRED_FRAMES}"
                        )

                        roll_number = ""

                else:

                    tracker.reset()

                    color = (0, 0, 255)

                    label = "Unknown Person"

                    roll_number = ""

                # Draw face bounding box
                cv2.rectangle(
                    frame,
                    (x1, y1),
                    (x2, y2),
                    color,
                    2
                )

                # Display student name
                cv2.putText(
                    frame,
                    label,
                    (max(5, x1), max(25, y1 - 15)),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.65,
                    color,
                    2
                )

                # Display roll number
                if roll_number:

                    cv2.putText(
                        frame,
                        f"Roll: {roll_number}",
                        (max(5, x1), min(frame.shape[0] - 45, y2 + 25)),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.55,
                        color,
                        2
                    )

                # Display cosine similarity
                if score is not None:

                    cv2.putText(
                        frame,
                        f"Similarity: {score:.4f}",
                        (15, 90),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.6,
                        color,
                        2
                    )

                # Display facial landmarks
                for point in face.kps:

                    x, y = point.astype(int)

                    cv2.circle(
                        frame,
                        (x, y),
                        2,
                        (255, 255, 0),
                        -1
                    )

            elif len(faces) > 1:

                tracker.reset()

                cv2.putText(
                    frame,
                    "Multiple faces detected",
                    (15, 90),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (0, 165, 255),
                    2
                )

            else:

                tracker.reset()

                cv2.putText(
                    frame,
                    "Waiting for student...",
                    (15, 90),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (0, 255, 255),
                    2
                )

            # Display FPS
            cv2.putText(
                frame,
                f"FPS: {fps:.1f}",
                (15, 30),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

            # Display registered student count
            cv2.putText(
                frame,
                f"Registered Students: {len(students)}",
                (15, 60),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (255, 255, 255),
                2
            )

            # Keyboard controls
            cv2.putText(
                frame,
                "Q: Exit | R: Reload Database",
                (15, frame.shape[0] - 15),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.55,
                (255, 255, 255),
                2
            )

            cv2.imshow("AttendAI - Recognition Test", frame)

            key = cv2.waitKey(1) & 0xFF

            if key == ord("q"):
                break

            elif key == ord("r"):

                with SessionLocal() as db:
                    students, embeddings = get_registered_students(db)

                tracker.reset()

                print(
                    f"Database reloaded: {len(students)} students"
                )

    finally:

        camera.release()
        cv2.destroyAllWindows()

        print("\nRecognition test stopped.")


if __name__ == "__main__":
    main()