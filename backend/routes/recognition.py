import cv2
import numpy as np
import threading
import time

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File
)

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.dependencies import get_db, get_current_teacher
from backend.models import (
    Teacher,
    Student,
    AttendanceSession,
    AttendanceRecord,
    FaceEmbedding
)

from backend.face_service import get_face_engine
from backend.attendance_service import mark_present

from ml.recognition_tracker import RecognitionTracker


router = APIRouter(
    prefix="/api/recognition",
    tags=["Recognition"]
)


THRESHOLD = 0.60
REQUIRED_FRAMES = 5

trackers = {}
tracker_lock = threading.Lock()


def reset_tracker(session_id):

    with tracker_lock:
        trackers.pop(session_id, None)


def update_tracker(session_id, student_id):

    with tracker_lock:

        now = time.monotonic()

        entry = trackers.get(session_id)

        if entry is None or now - entry["time"] > 3:

            entry = {
                "tracker": RecognitionTracker(
                    required_frames=REQUIRED_FRAMES
                ),
                "time": now
            }

            trackers[session_id] = entry

        tracker = entry["tracker"]

        entry["time"] = now

        confirmed = tracker.update(student_id)

        return confirmed, tracker.frame_count


@router.post("/{session_id}/frame")
def recognize_frame(
    session_id: int,
    image: UploadFile = File(...),
    db: Session = Depends(get_db),
    teacher: Teacher = Depends(get_current_teacher)
):

    session = db.get(AttendanceSession, session_id)

    if not session:
        raise HTTPException(
            status_code=404,
            detail="Session not found"
        )

    if session.teacher_id != teacher.id:
        raise HTTPException(
            status_code=403,
            detail="Unauthorized teacher"
        )

    if session.status != "IN_PROGRESS":

        reset_tracker(session_id)

        raise HTTPException(
            status_code=400,
            detail="Attendance session is not active"
        )

    if image.content_type not in ("image/jpeg", "image/png"):

        reset_tracker(session_id)

        raise HTTPException(
            status_code=400,
            detail="Invalid image type"
        )

    contents = image.file.read(2_000_001)

    if not contents or len(contents) > 2_000_000:

        reset_tracker(session_id)

        raise HTTPException(
            status_code=400,
            detail="Invalid image size"
        )

    array = np.frombuffer(contents, dtype=np.uint8)

    frame = cv2.imdecode(array, cv2.IMREAD_COLOR)

    if frame is None:

        reset_tracker(session_id)

        raise HTTPException(
            status_code=400,
            detail="Unable to decode image"
        )

    engine = get_face_engine()

    faces = engine.detect_faces(frame)

    if len(faces) == 0:

        reset_tracker(session_id)

        return {
            "status": "NO_FACE",
            "message": "No face detected"
        }

    if len(faces) > 1:

        reset_tracker(session_id)

        return {
            "status": "MULTIPLE_FACES",
            "message": "Only one student at a time"
        }

    face = faces[0]

    bounding_box = face.bbox.astype(int).tolist()

    live_embedding = engine.get_embedding(face)

    statement = (
        select(
            Student.id,
            Student.name,
            Student.roll_number,
            FaceEmbedding.embedding
        )
        .join(
            FaceEmbedding,
            Student.id == FaceEmbedding.student_id
        )
        .where(
            Student.created_at <= session.started_at,
            FaceEmbedding.model_name == "buffalo_l"
        )
        .order_by(Student.id)
    )

    students = db.execute(statement).all()

    if not students:

        reset_tracker(session_id)

        return {
            "status": "NO_STUDENTS",
            "message": "No eligible registered students"
        }

    embeddings = np.asarray(
        [student.embedding for student in students],
        dtype=np.float32
    )

    index, score = engine.identify_student(
        live_embedding,
        embeddings,
        THRESHOLD
    )

    if index is None:

        reset_tracker(session_id)

        return {
            "status": "UNKNOWN",
            "message": "Unknown student",
            "similarity": score,
            "bounding_box": bounding_box
        }

    student = students[index]

    existing_record = db.scalar(
        select(AttendanceRecord).where(
            AttendanceRecord.session_id == session_id,
            AttendanceRecord.student_id == student.id
        )
    )

    if existing_record:

        reset_tracker(session_id)

        return {
            "status": "ALREADY_RECORDED",
            "student_id": student.id,
            "name": student.name,
            "roll_number": student.roll_number,
            "attendance": existing_record.status,
            "similarity": score,
            "bounding_box": bounding_box
        }

    confirmed, frame_count = update_tracker(
        session_id,
        student.id
    )

    if not confirmed:

        return {
            "status": "VERIFYING",
            "frame_count": frame_count,
            "required_frames": REQUIRED_FRAMES,
            "similarity": score,
            "bounding_box": bounding_box
        }

    try:

        marked = mark_present(
            db=db,
            session_id=session_id,
            student_id=student.id,
            teacher_id=teacher.id
        )

        reset_tracker(session_id)

        return {
            "status": "MARKED" if marked else "ALREADY_RECORDED",
            "student_id": student.id,
            "name": student.name,
            "roll_number": student.roll_number,
            "similarity": score,
            "bounding_box": bounding_box
        }

    except ValueError as error:

        reset_tracker(session_id)

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )