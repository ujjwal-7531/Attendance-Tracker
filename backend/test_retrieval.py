import numpy as np

from backend.database import SessionLocal
from backend.student_service import get_registered_students


with SessionLocal() as db:

    students, embeddings = get_registered_students(db)


print("Total registered students:", len(students))

print("Embedding matrix shape:", embeddings.shape)

print("Embedding data type:", embeddings.dtype)

print(
    "Embedding norms:",
    np.linalg.norm(embeddings, axis=1)
)

print("\nRegistered Students:")

for student in students:

    print(
        student["id"],
        student["name"],
        student["roll_number"]
    )