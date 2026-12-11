import os
import random
import string
import time

from fastapi import APIRouter, Depends, HTTPException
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
    mahasiswa_academic_guidances,
)
from schemas import dosenSchema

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
        raise HTTPException(status_code=422, detail=e.errors())
    except SQLAlchemyError as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@router.post('/', status_code=201)
def add(item: dosenSchema, pddiktiDb: Session = Depends(get_pddikti_db)):
    try:
        pddiktiDb.add(Dosen(
            dikti_id=item.dikti_id,
            name=item.name,
            nidn="",
            nuptk="",
            program_study=None,
            pt_name=None,
            pt_nickname=None,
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
        ptNickname = os.getenv("PT_NICKNAME") or ""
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
                searchLecturers = pdd.search_dosen(f"{lecturer['dosen']} {ptNickname}")
                candidates = searchLecturers.get("data", []) if isinstance(searchLecturers, dict) else []

                for d in candidates:
                    if string.capwords(d.get("nama_pt") or "") != ptName:
                        continue

                    diktiId = d.get("id")
                    if not diktiId or diktiId in seenIds:
                        continue

                    seenIds.add(diktiId)

                    validLecturer = dosenSchema(
                        dikti_id=diktiId,
                        name=string.capwords(d.get("nama") or ""),
                        nidn=d.get("nidn"),
                        nuptk=d.get("nuptk"),
                        program_study=string.capwords(d.get("nama_prodi") or ""),
                        pt_name=string.capwords(d.get("nama_pt") or ""),
                        pt_nickname=d.get("sinkatan_pt"),
                    )

                    validLecturers.append(validLecturer)

                if index < total - 1:
                    time.sleep(random.uniform(1.0, 2.0))

        if validLecturers:
            valuesToUpsert = [
                {
                    "dikti_id": item.dikti_id,
                    "name": item.name,
                    "nidn": item.nidn,
                    "nuptk": item.nuptk,
                    "program_study": item.program_study,
                    "pt_name": item.pt_name,
                    "pt_nickname": item.pt_nickname,
                }
                for item in validLecturers
            ]

            upsertQuery = mysql_insert(Dosen).values(valuesToUpsert)
            upsertQuery = upsertQuery.on_duplicate_key_update(
                name=upsertQuery.inserted.name,
                nidn=upsertQuery.inserted.nidn,
                nuptk=upsertQuery.inserted.nuptk,
                program_study=upsertQuery.inserted.program_study,
                pt_name=upsertQuery.inserted.pt_name,
                pt_nickname=upsertQuery.inserted.pt_nickname,
            )

            pddiktiDb.execute(upsertQuery)
            pddiktiDb.commit()

        return validLecturers

    except ValidationError as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=422, detail=e.errors())
    except SQLAlchemyError as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {e!s}")
    except Exception as e:
        pddiktiDb.rollback()
        raise HTTPException(status_code=500, detail=f"Sync error: {e!s}")
