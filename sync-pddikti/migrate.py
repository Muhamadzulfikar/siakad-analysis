import os
import sys
from dotenv import load_dotenv
from yoyo import read_migrations, get_backend

load_dotenv()

# Susun URL koneksi dari variabel .env
db_user = os.getenv("DB_USER")
db_pass = os.getenv("DB_PASSWORD")
db_host = os.getenv("DB_HOST")
db_name = os.getenv("DB_PDDIKTI")

db_url = f"mysql://{db_user}:{db_pass}@{db_host}/{db_name}"

backend = get_backend(db_url)
migrations = read_migrations("migrations")

action = sys.argv[1] if len(sys.argv) > 1 else "apply"

with backend.lock():
    if action == "apply":
        backend.apply_migrations(backend.to_apply(migrations))
        print("Semua migrasi berhasil diterapkan.")
    elif action == "rollback":
        backend.rollback_migrations(backend.to_rollback(migrations))
        print("Rollback 1 migrasi terakhir berhasil.")
    else:
        print("Gunakan argumen: apply atau rollback")