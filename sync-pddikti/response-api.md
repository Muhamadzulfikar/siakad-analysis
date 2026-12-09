# API PDDIKTI Documentation

## Search Dosen

### Code
```python
from pddikti import Client

with Client() as pdd:
    result = pdd.search_dosen("nama dosen")
    print(result["data"])
```

## Response

```json
{
    "data": [
        {
            "id":"string",
            "nama": "string",
            "nidn": "string",
            "nuptk": "string",
            "nama_pt": "string",
            "sinkatan_pt": "string",
            "nama_prodi": "string"
        }
    ]
}
```

## Get Profile Dosen

### Code
```python
from pddikti import Client

with Client() as pdd:
    result = pdd.get_dosen_profile(dosen_id="dosen_id")
    print(result["data"])
```

### Response
```json
{
    "id_sdm": "string",
    "nama_dosen": "string",
    "nama_pt": "string",
    "nama_prodi": "string",
    "jenis_kelamin": "string",
    "jabatan_akademik": "string",
    "pendidikan_tertinggi": "string",
    "status_ikatan_kerja": "string",
    "status_aktivitas": "string"
}
```

## Get Teaching History

### code
```python
from pddikti import Client

with Client() as pdd:
    result = pdd.get_dosen_teaching_history(dosen_id="ywY2x_0-jYHruY0AmDjQSIHSkQXgnOXXC7cZLhVQm7fec5F4RaExDheGdsNNU9xjp4LShw==")
    print(result["data"])
```
### Response
```json
{
    "data": [
        {
            "id_sdm": "string",
            "nama_semester": "string",
            "kode_matkul": "string",
            "nama_matkul": "string",
            "nama_kelas": "string",
            "nama_pt": "string"
        }
    ]
}