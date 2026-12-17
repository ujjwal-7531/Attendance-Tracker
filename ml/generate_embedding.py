import cv2
import numpy as np
from insightface.app import FaceAnalysis

# Load detection and recognition models
app = FaceAnalysis(
    name="buffalo_l",
    providers=["CPUExecutionProvider"],
    allowed_modules=["detection", "recognition"]
)

app.prepare(ctx_id=-1, det_size=(640, 640))

camera = cv2.VideoCapture(0)

if not camera.isOpened():
    raise RuntimeError("Unable to access webcam")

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

        cv2.imshow("Embedding Generation", frame)

        key = cv2.waitKey(1) & 0xFF

        # Press 's' to inspect the embedding
        if key == ord("s"):

            if len(faces) != 1:
                print("Exactly one face is required")
                continue

            face = faces[0]

            embedding = face.embedding
            normalized_embedding = face.normed_embedding

            print("\n--- Raw Embedding ---")
            print("Type:", type(embedding))
            print("Shape:", embedding.shape)
            print("Data Type:", embedding.dtype)
            print("First 10 values:", embedding[:10])
            print("L2 Norm:", np.linalg.norm(embedding))

            print("\n--- Normalized Embedding ---")
            print("Shape:", normalized_embedding.shape)
            print("First 10 values:", normalized_embedding[:10])
            print("L2 Norm:", np.linalg.norm(normalized_embedding))

        if key == ord("q"):
            break

finally:
    camera.release()
    cv2.destroyAllWindows()