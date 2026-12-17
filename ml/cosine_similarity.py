import cv2
import numpy as np
from insightface.app import FaceAnalysis

# Load pretrained models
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

# Store reference embedding
reference_embedding = None

try:
    while True:
        success, frame = camera.read()

        if not success:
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

        cv2.imshow("Cosine Similarity", frame)

        key = cv2.waitKey(1) & 0xFF

        # Save reference embedding
        if key == ord("s"):

            if len(faces) != 1:
                print("Exactly one face is required")
                continue

            reference_embedding = faces[0].normed_embedding.copy()

            print("\nReference embedding saved!")

        # Compare current face with reference
        elif key == ord("c"):

            if reference_embedding is None:
                print("Save a reference embedding first")
                continue

            if len(faces) != 1:
                print("Exactly one face is required")
                continue

            current_embedding = faces[0].normed_embedding

            similarity = np.dot(
                reference_embedding,
                current_embedding
            )

            print(f"Cosine Similarity: {similarity:.4f}")

        # Reset reference embedding
        elif key == ord("r"):

            reference_embedding = None
            print("Reference embedding cleared")

        # Close camera
        elif key == ord("q"):
            break

finally:
    camera.release()
    cv2.destroyAllWindows()