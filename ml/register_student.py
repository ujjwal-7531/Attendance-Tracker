import cv2
import numpy as np
from insightface.app import FaceAnalysis

# Initialize pretrained models
app = FaceAnalysis(
    name="buffalo_l",
    providers=["CPUExecutionProvider"],
    allowed_modules=["detection", "recognition"]
)

app.prepare(ctx_id=-1, det_size=(640, 640))

# Initialize webcam
camera = cv2.VideoCapture(0)

if not camera.isOpened():
    raise RuntimeError("Unable to access webcam")

# Store captured embeddings
embeddings = []

required_samples = 15

try:
    while len(embeddings) < required_samples:

        success, frame = camera.read()

        if not success:
            print("Failed to capture frame")
            break

        faces = app.get(frame)

        for face in faces:

            x1, y1, x2, y2 = face.bbox.astype(int)

            cv2.rectangle(
                frame,
                (x1, y1),
                (x2, y2),
                (0, 255, 0),
                2
            )

        # Display capture progress
        cv2.putText(
            frame,
            f"Captured: {len(embeddings)}/{required_samples}",
            (10, 30),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.8,
            (0, 255, 0),
            2
        )

        cv2.putText(
            frame,
            "S: Capture | Q: Quit",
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

            embedding = faces[0].normed_embedding.copy()

            embeddings.append(embedding)

            print(f"Captured {len(embeddings)}/{required_samples}")

        elif key == ord("q"):
            break

finally:
    camera.release()
    cv2.destroyAllWindows()

# Generate representative embedding
if len(embeddings) == required_samples:

    embeddings = np.array(embeddings)

    print("\nEmbeddings shape:", embeddings.shape)

    mean_embedding = np.mean(embeddings, axis=0)

    print("Mean embedding shape:", mean_embedding.shape)

    print("Norm before normalization:",
          np.linalg.norm(mean_embedding))

    # Normalize mean embedding
    norm = np.linalg.norm(mean_embedding)

    if not np.isfinite(norm) or norm == 0:
        raise ValueError("Invalid mean embedding")

    final_embedding = mean_embedding / norm

    print("Final embedding shape:", final_embedding.shape)

    print("Final embedding norm:",
          np.linalg.norm(final_embedding))

    print("Representative embedding generated successfully!")

else:
    print("Registration cancelled")