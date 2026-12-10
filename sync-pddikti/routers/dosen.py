import os
import time
import random
from typing import List
import string
from fastapi import APIRouter, Depends, HTTPException
from mysql.connector import Error
from pydantic import ValidationError
from database import getPddiktiDb, getSiakadDb
from schemas import dosenSchema
from pddikti import Client

router = APIRouter(
    prefix="/dosen",
    tags=["Dosen"]
)

@router.post('/', status_code=201)
def add(item: dosenSchema, pddiktiConn=Depends(getPddiktiDb)):
    try:
        with pddiktiConn.cursor() as pddiktiCursor:
            query = """
            INSERT INTO dosen (dikti_id, name, nidn, nuptk, program_study, pt_name, pt_nickname)
            VALUES (%s, %s, %s, %s, %s, %s, %s)"""

            pddiktiCursor.execute(query, (item.dikti_id, item.name, "", "", None, None, None))

        pddiktiConn.commit()

        return {'message': 'Successfully Store Dosen'}

    except ValidationError as e:
        pddiktiConn.rollback()
        raise HTTPException(status_code=422, detail=e.errors())
    except Error as e:
        pddiktiConn.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        pddiktiConn.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/sync", response_model=List[dosenSchema])
def sync(siakadConn = Depends(getSiakadDb), pddiktiConn = Depends(getPddiktiDb)):
    try:
        ptName = string.capwords(os.getenv("PT_NAME") or "")
        ptNickname = os.getenv("PT_NICKNAME") or ""
        validLecturers: List[dosenSchema] = []
        seenIds = set()

        with siakadConn.cursor(dictionary=True) as siakadCursor:
            siakadCursor.execute("""
                SELECT DISTINCT name AS dosen FROM dosen_list AS dl WHERE EXISTS
                (SELECT 1 FROM dosen_kelas_laporan AS dkl WHERE dkl.dosen_uuid = dl.uuid) OR EXISTS
                (SELECT 1 FROM mahasiswa_academic_guidances AS mag WHERE mag.dosen_uuid = dl.uuid)
            """)
            uniqueLecturers = siakadCursor.fetchall()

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
            upsert_query = """
                INSERT INTO dosen (dikti_id, name, nidn, nuptk, program_study, pt_name, pt_nickname) 
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE 
                    name = VALUES(name), 
                    nidn = VALUES(nidn), 
                    nuptk = VALUES(nuptk), 
                    program_study = VALUES(program_study), 
                    pt_name = VALUES(pt_name), 
                    pt_nickname = VALUES(pt_nickname)
            """
            
            values_to_upsert = [
                (
                    item.dikti_id,
                    item.name,
                    item.nidn,
                    item.nuptk,
                    item.program_study,
                    item.pt_name,
                    item.pt_nickname,
                )
                for item in validLecturers
            ]

            with pddiktiConn.cursor(dictionary=True) as pddiktiCursor:
                pddiktiCursor.executemany(upsert_query, values_to_upsert)
            
            pddiktiConn.commit()

        return validLecturers

    except ValidationError as e:
        pddiktiConn.rollback()
        raise HTTPException(status_code=422, detail=e.errors())
    except Error as e:
        pddiktiConn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    except Exception as e:
        pddiktiConn.rollback()
        raise HTTPException(status_code=500, detail=f"Sync error: {str(e)}")