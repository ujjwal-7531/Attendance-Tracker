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
    
class TeacherRegisterRequest(BaseModel):

    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)
    registration_code: str = Field(min_length=1, max_length=128)