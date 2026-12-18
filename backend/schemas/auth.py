from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):

    email: EmailStr
    password: str = Field(min_length=1, max_length=256)


class TeacherResponse(BaseModel):

    id: int
    name: str
    email: str


class LoginResponse(BaseModel):

    access_token: str
    token_type: str
    teacher: TeacherResponse