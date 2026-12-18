import os
import jwt

from datetime import datetime, timedelta, timezone
from pathlib import Path

from dotenv import load_dotenv
from pwdlib import PasswordHash
import hashlib
import hmac


BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")

SECRET_KEY = os.environ["JWT_SECRET_KEY"]
ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "120"))

password_hash = PasswordHash.recommended()


def hash_password(password: str):

    return password_hash.hash(password)


def verify_password(password: str, hashed_password: str):

    return password_hash.verify(password, hashed_password)


def create_access_token(teacher_id: int):

    now = datetime.now(timezone.utc)

    payload = {
        "sub": str(teacher_id),
        "iat": now,
        "exp": now + timedelta(minutes=EXPIRE_MINUTES)
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


def decode_access_token(token: str):

    return jwt.decode(
        token,
        SECRET_KEY,
        algorithms=[ALGORITHM],
        options={"require": ["sub", "exp", "iat"]}
    )
    
STUDENT_ACCESS_SECRET = os.environ["STUDENT_ACCESS_SECRET"]


def generate_student_code(student_id: int):

    digest = hmac.new(
        STUDENT_ACCESS_SECRET.encode(),
        str(student_id).encode(),
        hashlib.sha256
    ).hexdigest()

    return digest[:12].upper()


def verify_student_code(student_id: int, code: str):

    expected_code = generate_student_code(student_id)

    return hmac.compare_digest(
        expected_code,
        code.strip().upper()
    )