from string import capwords
import os
import random
import string
import time
import uuid6

from fastapi import APIRouter, Depends, HTTPException
from fastapi.encoders import jsonable_encoder
from pddikti import Client
from pydantic import ValidationError
from sqlalchemy import or_, select
from sqlalchemy.dialects.mysql import insert as mysql_insert
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import get_pddikti_db, get_siakad_db
from models import (
    Dosen,
    dosen_kelas_laporan,
    dosen_list,
    mahasiswa_academic_guidances, DosenTeachingHistory,
)
from schemas import dosenSchema, dosenCreateSchema, dosenTeachingHistorySchema

router = APIRouter(
    prefix="/dosen",
    tags=["Dosen"]
)

@router.get('/', response_model = list[dosenSchema])
def all(pddiktiDb: Session = Depends(get_pddikti_db)):
    try:
        pddiktiLecturer = pddiktiDb.execute(
            select(Dosen)
        ).scalars().all()

        return pddiktiLecturer
    except ValidationError as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=422, detail=jsonable_encoder(e.errors()))
    except SQLAlchemyError as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@router.post('/', status_code=201)
def add(item:dosenCreateSchema, pddiktiDb: Session = Depends(get_pddikti_db)):
    try:
        pddiktiDb.add(Dosen(
            id=str(uuid6.uuid7()),
            dikti_id=item.dikti_id,
            name=item.name,
            program_study=None,
            pt_name=capwords(os.getenv("PT_NAME")),
        ))

        pddiktiDb.commit()

        return {'message': 'Successfully Store Dosen'}

    except ValidationError as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=422, detail=e.errors())
    except SQLAlchemyError as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@router.get('/compare')
def compare(siakadDb: Session = Depends(get_siakad_db), pddiktiDb: Session = Depends(get_pddikti_db)):
    try:
        hasTeachingClass = (
            select(1)
            .where(dosen_kelas_laporan.c.dosen_uuid == dosen_list.c.uuid)
            .exists()
        )
        hasAcademicGuidance = (
            select(1)
            .where(mahasiswa_academic_guidances.c.dosen_uuid == dosen_list.c.uuid)
            .exists()
        )
        lecturerQuery = (
            select(dosen_list.c.name.label("dosen"))
            .where(or_(hasTeachingClass, hasAcademicGuidance))
            .distinct()
        )

        siakadLecturer = siakadDb.execute(lecturerQuery).mappings().all()

        pddiktiLecturer = pddiktiDb.execute(
            select(Dosen.dikti_id, Dosen.name)
        ).all()

        pddiktiNames = {name for _, name in pddiktiLecturer}

        missingLecturers = [
            lecturer["dosen"]
            for lecturer in siakadLecturer
            if lecturer["dosen"] not in pddiktiNames
        ]

        return {
            "total_siakad": len(siakadLecturer),
            "total_pddikti": len(pddiktiLecturer),
            "total_missing": len(missingLecturers),
            "missing": missingLecturers,
        }

    except ValidationError as e:
        raise HTTPException(status_code=422, detail=e.errors())
    except SQLAlchemyError as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail={str(e)})
    except Exception as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail={str(e)})

@router.post("/sync", response_model=list[dosenSchema])
def sync(siakadDb: Session = Depends(get_siakad_db), pddiktiDb: Session = Depends(get_pddikti_db)):
    try:
        ptName = string.capwords(os.getenv("PT_NAME") or "")
        validLecturers: list[dosenSchema] = []
        seenIds = set()

        hasTeachingClass = (
            select(1)
            .where(dosen_kelas_laporan.c.dosen_uuid == dosen_list.c.uuid)
            .exists()
        )
        hasAcademicGuidance = (
            select(1)
            .where(mahasiswa_academic_guidances.c.dosen_uuid == dosen_list.c.uuid)
            .exists()
        )
        lecturerQuery = (
            select(dosen_list.c.name.label("dosen"))
            .where(or_(hasTeachingClass, hasAcademicGuidance))
            .distinct()
        )
        uniqueLecturers = siakadDb.execute(lecturerQuery).mappings().all()

        total = len(uniqueLecturers)

        with Client() as pdd:
            for index, lecturer in enumerate(uniqueLecturers):
                searchLecturers = pdd.search_dosen(f"{lecturer['dosen']} {ptName}")
                candidates = searchLecturers.get("data", []) if isinstance(searchLecturers, dict) else []

                for d in candidates:
                    if string.capwords(d.get("nama_pt") or "") != ptName:
                        continue

                    diktiId = d.get("id")
                    if not diktiId or diktiId in seenIds:
                        continue

                    seenIds.add(diktiId)

                    validLecturer = dosenSchema(
                        id=str(uuid6.uuid7()),
                        dikti_id=diktiId,
                        name=string.capwords(d.get("nama") or ""),
                        program_study=string.capwords(d.get("nama_prodi") or ""),
                        pt_name=string.capwords(d.get("nama_pt") or "")
                    )

                    validLecturers.append(validLecturer)

                if index < total - 1:
                    time.sleep(random.uniform(1.0, 2.0))

        if validLecturers:
            valuesToUpsert = [
                {
                    "id": item.id,
                    "dikti_id": item.dikti_id,
                    "name": item.name,
                    "program_study": item.program_study,
                    "pt_name": item.pt_name
                }
                for item in validLecturers
            ]

            upsertQuery = mysql_insert(Dosen).values(valuesToUpsert)
            upsertQuery = upsertQuery.on_duplicate_key_update(
                name=upsertQuery.inserted.name,
                program_study=upsertQuery.inserted.program_study,
                pt_name=upsertQuery.inserted.pt_name,
            )

            pddiktiDb.execute(upsertQuery)
            pddiktiDb.commit()

        return validLecturers

    except ValidationError as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=422, detail=jsonable_encoder(e.errors()))
    except SQLAlchemyError as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {e!s}")
    except Exception as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail=f"Sync error: {e!s}")

@router.post("/search", response_model=list[dosenSchema])
def search(name: str, pddiktiDb: Session = Depends(get_pddikti_db)):
    try:
        ptName = string.capwords(os.getenv("PT_NAME") or "")
        seenLecturerIds = set()
        validLecturers: list[dosenSchema] = []
        validHistories: list[dosenTeachingHistorySchema] = []

        existingDiktiIds = set(
            pddiktiDb.execute(select(Dosen.dikti_id)).scalars().all()
        )

        with Client() as pdd:
            search = pdd.search_dosen(f"{name} {ptName}")
            lecturers = search.get("data", []) if isinstance(search, dict) else []

            for lecturer in lecturers:
                diktiId = lecturer.get("id")

                if not diktiId or diktiId in seenLecturerIds or diktiId in existingDiktiIds:
                    continue

                seenLecturerIds.add(diktiId)

                teachingHistory = pdd.get_dosen_teaching_history(dosen_id=diktiId)
                time.sleep(random.uniform(1.0, 2.0))
                teachingHistories = teachingHistory.get("data", []) if isinstance(teachingHistory, dict) else []

                dosenId = str(uuid6.uuid7())
                seenHistoryKeys = set()
                lecturerAdded = False

                for history in teachingHistories:
                    rows = (history.get("rows") or []) if isinstance(history, dict) else []

                    for row in rows:
                        if string.capwords(row.get("nama_pt") or "") != ptName:
                            continue

                        semester = history.get("semester")
                        courseCode = row.get("kode_matkul")
                        classCode = row.get("nama_kelas")
                        courseName = row.get("nama_matkul")
                        historyKey = (semester, courseCode, classCode)

                        if historyKey in seenHistoryKeys:
                            continue

                        try:
                            validHistory = dosenTeachingHistorySchema(
                                dosen_id=dosenId,
                                semester=semester,
                                course_code=courseCode,
                                class_code=classCode,
                                course_name=courseName,
                                pt_name=ptName,
                            )

                            validLecturer = None

                            if not lecturerAdded:
                                validLecturer = dosenSchema(
                                    id=dosenId,
                                    dikti_id=diktiId,
                                    name=string.capwords(lecturer.get("nama") or ""),
                                    program_study=None,
                                    pt_name=ptName,
                                )
                        except ValidationError:
                            continue

                        seenHistoryKeys.add(historyKey)
                        validHistories.append(validHistory)

                        if validLecturer is not None:
                            validLecturers.append(validLecturer)
                            lecturerAdded = True

        if validLecturers:
            upsertLecturers = [
                {
                    "id": item.id,
                    "dikti_id": item.dikti_id,
                    "name": item.name,
                    "program_study": item.program_study,
                    "pt_name": item.pt_name
                }
                for item in validLecturers
            ]

            upsertLecturerQuery = mysql_insert(Dosen).values(upsertLecturers)

            upsertLecturerQuery = upsertLecturerQuery.on_duplicate_key_update(
                name=upsertLecturerQuery.inserted.name,
                program_study=upsertLecturerQuery.inserted.program_study,
                pt_name=upsertLecturerQuery.inserted.pt_name,
            )

            pddiktiDb.execute(upsertLecturerQuery)
            pddiktiDb.flush()

        if validHistories:
            upsertTeachingHistory = [
                {
                    "dosen_id": item.dosen_id,
                    "semester": item.semester,
                    "course_code": item.course_code,
                    "class_code": item.class_code,
                    "course_name": item.course_name,
                    "pt_name": item.pt_name,
                }
                for item in validHistories
            ]

            upsertTeachingHistoryQuery = mysql_insert(DosenTeachingHistory).values(upsertTeachingHistory)
            upsertTeachingHistoryQuery = upsertTeachingHistoryQuery.on_duplicate_key_update(
                course_name=upsertTeachingHistoryQuery.inserted.course_name,
                pt_name=upsertTeachingHistoryQuery.inserted.pt_name,
            )

            pddiktiDb.execute(upsertTeachingHistoryQuery)

        if validLecturers or validHistories:
            pddiktiDb.commit()

        return validLecturers
    except ValidationError as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=422, detail=jsonable_encoder(e.errors()))
    except SQLAlchemyError as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail=str(e))