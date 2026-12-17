import numpy as np
from insightface.app import FaceAnalysis


class FaceEngine:

    def __init__(self):

        self.app = FaceAnalysis(
            name="buffalo_l",
            providers=["CPUExecutionProvider"],
            allowed_modules=["detection", "recognition"]
        )

        self.app.prepare(
            ctx_id=-1,
            det_size=(640, 640)
        )

    def detect_faces(self, frame):

        return self.app.get(frame)

    def get_embedding(self, face):

        return face.normed_embedding.copy()

    def generate_mean_embedding(self, embeddings):

        embeddings = np.asarray(embeddings, dtype=np.float32)

        if (
            embeddings.ndim != 2
            or embeddings.shape[0] == 0
            or embeddings.shape[1] != 512
        ):
            raise ValueError("Invalid embedding dimensions")

        if not np.isfinite(embeddings).all():
            raise ValueError("Invalid embedding values")

        mean_embedding = np.mean(embeddings, axis=0)

        norm = np.linalg.norm(mean_embedding)

        if not np.isfinite(norm) or norm == 0:
            raise ValueError("Invalid mean embedding")

        return mean_embedding / norm

    def calculate_similarity(self, embedding_a, embedding_b):

        return float(np.dot(embedding_a, embedding_b))
    
    def identify_student(
        self,
        live_embedding,
        registered_embeddings,
        threshold=0.60
    ):

        if len(registered_embeddings) == 0:
            return None, None

        similarities = np.dot(
            registered_embeddings,
            live_embedding
        )

        best_index = int(np.argmax(similarities))

        best_score = float(similarities[best_index])

        if not np.isfinite(best_score):
            return None, None

        if best_score >= threshold:
            return best_index, best_score

        return None, best_score