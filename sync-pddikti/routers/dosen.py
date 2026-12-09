import os
import time
import random
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from mysql.connector import Error
from pydantic import ValidationError
from database import get_pddikti_db, get_siakad_db
from schemas import dosenSchema
from pddikti import Client

router = APIRouter(
    prefix="/dosen",
    tags=["Dosen"]
)

@router.post("/sync", response_model=List[dosenSchema])
def sync(
    siakad_conn = Depends(get_siakad_db),
    pddikti_conn = Depends(get_pddikti_db)
):
    unique_lecturer_query = """
        SELECT DISTINCT
            dl.name AS dosen
        FROM
            dosen_kelas_laporan AS dkl
        JOIN 
            dosen_list AS dl ON dkl.dosen_uuid = dl.uuid AND dl.deleted_at IS NULL
        WHERE
            dkl.deleted_at IS NULL
    """

    upsert_dosen_query = """
        INSERT INTO dosen (dikti_id, name, nidn, nuptk, program_study)
        VALUES (%s, %s, %s, %s, %s)
        ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            nidn = VALUES(nidn),
            nuptk = VALUES(nuptk),
            program_study = VALUES(program_study)
    """

    pt_name = os.getenv("PT_NAME")

    try:
        with siakad_conn.cursor(dictionary=True) as siakad_cursor:
            siakad_cursor.execute(unique_lecturer_query)
            unique_lecturers = siakad_cursor.fetchall()

        validated_lecturers: List[dosenSchema] = []
        total = len(unique_lecturers)

        with Client() as pdd, pddikti_conn.cursor(dictionary=True) as pddikti_cursor:
            for index, lecturer in enumerate(unique_lecturers):
                nama_dosen = lecturer["dosen"]
                search_results = pdd.search_dosen(f"{nama_dosen} ITEBA")

                # Pastikan dict 'data' ada dan tidak kosong
                data_list = search_results.get("data") if isinstance(search_results, dict) else []

                top_match = next(
                    (d for d in data_list if d.get("nama_pt") == pt_name),
                    None
                )

                if top_match:
                    dosen_valid = dosenSchema(
                        dikti_id=top_match.get("id"),
                        name=top_match.get("nama"),
                        nidn=top_match.get("nidn"),
                        nuptk=top_match.get("nuptk"),
                        program_study=top_match.get("nama_prodi")
                    )

                    pddikti_cursor.execute(
                        upsert_dosen_query,
                        (
                            dosen_valid.dikti_id,
                            dosen_valid.name,
                            dosen_valid.nidn,
                            dosen_valid.nuptk,
                            dosen_valid.program_study,
                        )
                    )

                    validated_lecturers.append(dosen_valid)

                if index < total - 1:
                    time.sleep(random.uniform(1.0, 2.0))

            pddikti_conn.commit()

        return validated_lecturers

    except ValidationError as e:
        pddikti_conn.rollback()
        raise HTTPException(status_code=422, detail=e.errors())
    except Error as e:
        pddikti_conn.rollback()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
    except Exception as e:
        pddikti_conn.rollback()
        raise HTTPException(status_code=500, detail=f"Sync error: {str(e)}")