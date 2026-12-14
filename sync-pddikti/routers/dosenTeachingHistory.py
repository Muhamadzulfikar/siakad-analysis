import os
import string

from fastapi import APIRouter, Depends, HTTPException
from pddikti import Client
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.dialects.mysql import insert as mysql_insert
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import get_pddikti_db
from models import Dosen, DosenTeachingHistory
from schemas import dosenTeachingHistorySchema

router = APIRouter(
    prefix="/dosen-teaching-history",
    tags=["Dosen Teaching History"]
)

@router.post("/{dosen_dikti_id}/sync", response_model=list[dosenTeachingHistorySchema])
def sync(dosen_dikti_id: str, pddiktiDb: Session = Depends(get_pddikti_db)):
    try:
        dosen = pddiktiDb.execute(
            select(Dosen).where(Dosen.dikti_id == dosen_dikti_id)
        ).scalars().first()

        if dosen is None:
            raise HTTPException(status_code=404, detail="Dosen not found")

        ptName = string.capwords(os.getenv("PT_NAME") or "")
        validHistories: list[dosenTeachingHistorySchema] = []

        with Client() as pdd:
            teachingHistory = pdd.get_dosen_teaching_history(dosen_id=dosen.dikti_id)

        histories = teachingHistory.get("data", []) if isinstance(teachingHistory, dict) else []

        for item in histories:
            for row in item.get("rows") or "":
                if string.capwords(row.get("nama_pt") or "") != ptName:
                    continue

                validHistory = dosenTeachingHistorySchema(
                    dosen_dikti_id=dosen.dikti_id,
                    semester=item.get("semester"),
                    course_code=row.get("kode_matkul"),
                    class_code=row.get("nama_kelas"),
                    course_name=row.get("nama_matkul"),
                    pt_name=row.get("nama_pt"),
                )

                validHistories.append(validHistory)

        if validHistories:
            valuesToUpsert = [
                {
                    "dosen_dikti_id": item.dosen_dikti_id,
                    "semester": item.semester,
                    "course_code": item.course_code,
                    "class_code": item.class_code,
                    "course_name": item.course_name,
                    "pt_name": item.pt_name,
                } for item in validHistories
            ]

            upsertQuery = mysql_insert(DosenTeachingHistory).values(valuesToUpsert)
            upsertQuery = upsertQuery.on_duplicate_key_update(
                semester=upsertQuery.inserted.semester,
                course_code=upsertQuery.inserted.course_code,
                class_code=upsertQuery.inserted.class_code,
                course_name=upsertQuery.inserted.course_name,
                pt_name=upsertQuery.inserted.pt_name,
            )

            pddiktiDb.execute(upsertQuery)
            pddiktiDb.commit()

        return validHistories

    except HTTPException:
        raise
    except ValidationError as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=422, detail=e.errors())
    except SQLAlchemyError as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {e!s}")
    except Exception as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail=f"Sync error: {e!s}")
