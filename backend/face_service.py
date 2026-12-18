import cv2
import numpy as np

from functools import lru_cache
from fastapi import UploadFile

from ml.face_engine import FaceEngine


REQUIRED_SAMPLES = 15


@lru_cache(maxsize=1)
def get_face_engine():

    return FaceEngine()


def generate_student_embedding(images: list[UploadFile]):

    if len(images) != REQUIRED_SAMPLES:
        raise ValueError("Exactly 15 images are required")

    engine = get_face_engine()

    embeddings = []

    for index, image in enumerate(images, start=1):

        if image.content_type not in ("image/jpeg", "image/png"):
            raise ValueError(f"Invalid image type at sample {index}")

        contents = image.file.read(2_000_001)

        if len(contents) > 2_000_000:
            raise ValueError("Each image must be below 2 MB")

        if not contents:
            raise ValueError(f"Empty image at sample {index}")

        array = np.frombuffer(contents, dtype=np.uint8)

        frame = cv2.imdecode(array, cv2.IMREAD_COLOR)

        if frame is None:
            raise ValueError(f"Invalid image at sample {index}")

        faces = engine.detect_faces(frame)

        if len(faces) != 1:
            raise ValueError(
                f"Sample {index} must contain exactly one face"
            )

        embedding = engine.get_embedding(faces[0])

        embeddings.append(embedding)

    return engine.generate_mean_embedding(embeddings)