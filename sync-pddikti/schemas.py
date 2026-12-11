from typing import Optional
from pydantic import BaseModel, Field

class dosenSchema(BaseModel):
    dikti_id: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    nidn: Optional['str'] = None
    nuptk: Optional['str'] = None
    program_study: Optional['str'] = None
    pt_name: Optional['str'] = None
    pt_nickname: Optional['str'] = None

class dosenTeachingHistorySchema(BaseModel):
    dosen_dikti_id: str = Field(..., min_length=1)
    semester: str = Field(..., min_length=1)
    course_code: str = Field(..., min_length=1)
    class_code: str = Field(..., min_length=1)
    course_name: str = Field(..., min_length=1)
    pt_name: str = Field(..., min_length=1)

class dosenProfileSchema(BaseModel):
    dosen_dikti_id: str = Field(..., min_length=1)
    functional_position: str = Field(..., min_length=1)
    latest_education: str = Field(..., min_length=1)
    employement_status: str = Field(..., min_length=1)
    activity_status: str = Field(..., min_length=1)

class dosenResearchSchema(BaseModel):
    dosen_dikti_id: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    year: str = Field(..., min_length=1)
    type: str = Field(..., min_length=1)
    funding_resource: str = Field(..., min_length=1)

class dosenPkmSchema(BaseModel):
    dosen_dikti_id: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    year: str = Field(..., min_length=1)