from fastapi import APIRouter, Depends, HTTPException
from mysql.connector import Error
from database import get_db
from schemas import dosenSchema
from pddikti import Client

router = APIRouter(
    prefix="/dosen",
    tags=["Dosen"]
)

@router.get("/")
def get_semua_barang(conn=Depends(get_db)):
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("SELECT * FROM barang")
        hasil = cursor.fetchall()
        return {"status": "sukses", "data": hasil}
    finally:
        cursor.close()

@router.post("/", status_code=201)
def tambah_barang(item: dosenSchema, conn=Depends(get_db)):
    cursor = conn.cursor()
    query = "INSERT INTO barang (nama, stok, harga) VALUES (%s, %s, %s)"
    values = (item.nama, item.stok, item.harga)
    try:
        cursor.execute(query, values)
        conn.commit()
        return {
            "status": "sukses",
            "message": "Barang berhasil ditambahkan",
            "id_baru": cursor.lastrowid
        }
    except Error as e:
        conn.rollback()
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        cursor.close()

@router.put("/{barang_id}")
def update_barang(barang_id: int, item: dosenSchema, conn=Depends(get_db)):
    cursor = conn.cursor()
    query = "UPDATE barang SET nama = %s, stok = %s, harga = %s WHERE id = %s"
    values = (item.nama, item.stok, item.harga, barang_id)
    try:
        cursor.execute(query, values)
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Barang tidak ditemukan")
        return {"status": "sukses", "message": "Data barang diperbarui"}
    finally:
        cursor.close()

@router.delete("/{barang_id}")
def hapus_barang(barang_id: int, conn=Depends(get_db)):
    cursor = conn.cursor()
    try:
        cursor.execute("DELETE FROM barang WHERE id = %s", (barang_id,))
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Barang tidak ditemukan")
        return {"status": "sukses", "message": "Barang berhasil dihapus"}
    finally:
        cursor.close()