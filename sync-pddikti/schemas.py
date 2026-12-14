from typing import Optional
from pydantic import BaseModel, Field

class dosenSchema(BaseModel):
    id: str = Field(..., min_length=36)
    dikti_id: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    program_study: Optional['str'] = None
    pt_name: Optional['str'] = None

class dosenCreateSchema(BaseModel):
    dikti_id: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    program_study: Optional['str'] = None
    pt_name: Optional['str'] = None

class dosenTeachingHistorySchema(BaseModel):
    dosen_id: str = Field(..., min_length=36)
    semester: str = Field(..., min_length=1)
    course_code: str = Field(..., min_length=1)
    class_code: str = Field(..., min_length=1)
    course_name: str = Field(..., min_length=1)
    pt_name: str = Field(..., min_length=1)