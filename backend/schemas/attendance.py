from datetime import date
from typing import Literal

from pydantic import BaseModel


class DateRequest(BaseModel):
    attendance_date: date


class AttendanceUpdate(BaseModel):
    student_id: int
    status: Literal["PRESENT", "ABSENT"]