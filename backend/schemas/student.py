from pydantic import BaseModel, Field, ConfigDict


class StudentUpdate(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    name: str = Field(min_length=1, max_length=100)
    roll_number: str = Field(min_length=1, max_length=30)