import cv2
from insightface.app import FaceAnalysis

# Load only the face detection model
app = FaceAnalysis(
    name="buffalo_l",
    providers=["CPUExecutionProvider"],
    allowed_modules=["detection"]
)

app.prepare(ctx_id=-1, det_size=(640, 640))

# Initialize webcam
camera = cv2.VideoCapture(0)

if not camera.isOpened():
    raise RuntimeError("Unable to access webcam")

try:
    while True:
        success, frame = camera.read()

        if not success:
            break

        # Detect faces
        faces = app.get(frame)

        for face in faces:

            # Extract bounding box coordinates
            x1, y1, x2, y2 = face.bbox.astype(int)

            # Extract detection confidence
            confidence = face.det_score

            # Draw bounding box
            cv2.rectangle(
                frame,
                (x1, y1),
                (x2, y2),
                (0, 255, 0),
                2
            )

            # Display detection confidence
            cv2.putText(
                frame,
                f"Face: {confidence:.2f}",
                (x1, max(20, y1 - 10)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (0, 255, 0),
                2
            )

            # Draw facial landmarks
            for point in face.kps:
                x, y = point.astype(int)

                cv2.circle(
                    frame,
                    (x, y),
                    3,
                    (0, 0, 255),
                    -1
                )

        # Display total detected faces
        cv2.putText(
            frame,
            f"Total Faces: {len(faces)}",
            (10, 30),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.7,
            (255, 0, 0),
            2
        )

        cv2.imshow("Face Detection", frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

finally:
    camera.release()
    cv2.destroyAllWindows()