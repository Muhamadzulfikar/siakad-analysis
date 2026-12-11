from datetime import datetime

from sqlalchemy import TIMESTAMP, Column, MetaData, String, Table, func
from sqlalchemy.orm import Mapped, mapped_column

from database import Base


class Dosen(Base):
    __tablename__ = "dosen"

    id: Mapped[int] = mapped_column(primary_key=True)
    dikti_id: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    nidn: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    nuptk: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    program_study: Mapped[str | None] = mapped_column(String(255))
    pt_name: Mapped[str | None] = mapped_column(String(255))
    pt_nickname: Mapped[str | None] = mapped_column(String(255))
    created_at: Mapped[datetime | None] = mapped_column(
        TIMESTAMP, server_default=func.current_timestamp()
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        TIMESTAMP, server_default=func.current_timestamp()
    )

class DosenTeachingHistory(Base):
    __tablename__ = "dosen_teaching_history"

    id: Mapped[int] = mapped_column(primary_key=True)
    dosen_dikti_id: Mapped[str] = mapped_column(String(255), nullable=False)
    semester: Mapped[str] = mapped_column(String(255), nullable=False)
    course_code: Mapped[str] = mapped_column(String(255), nullable=False)
    class_code: Mapped[str] = mapped_column(String(255), nullable=False)
    course_name: Mapped[str] = mapped_column(String(255), nullable=False)
    pt_name: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime | None] = mapped_column(
        TIMESTAMP, server_default=func.current_timestamp()
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        TIMESTAMP, server_default=func.current_timestamp()
    )

siakad_metadata = MetaData()

dosen_list = Table(
    "dosen_list",
    siakad_metadata,
    Column("uuid", String(255), primary_key=True),
    Column("name", String(255), nullable=False),
)

dosen_kelas_laporan = Table(
    "dosen_kelas_laporan",
    siakad_metadata,
    Column("uuid", String(255), primary_key=True),
    Column("dosen_uuid", String(255)),
)

mahasiswa_academic_guidances = Table(
    "mahasiswa_academic_guidances",
    siakad_metadata,
    Column("dosen_uuid", String(255)),
)
