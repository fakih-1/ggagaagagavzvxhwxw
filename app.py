from __future__ import annotations

import os
import sqlite3
from datetime import date, datetime
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

from flask import Flask, jsonify, render_template, request

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = Path(os.environ.get("ABSENSI_DB", BASE_DIR / "absensiku.db"))
STATUSES = ("Hadir", "Izin", "Sakit", "Alpa")

app = Flask(__name__)
LOCAL_TIMEZONE = ZoneInfo("Asia/Jakarta")


def get_db() -> sqlite3.Connection:
    """Buka koneksi SQLite dengan foreign key dan hasil berbentuk dictionary."""
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def init_db() -> None:
    """Buat tabel pertama kali dan isi data contoh agar preview langsung terlihat."""
    with get_db() as db:
        db.executescript(
            """
            CREATE TABLE IF NOT EXISTS members (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL COLLATE NOCASE UNIQUE,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS attendance_dates (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date_value TEXT NOT NULL UNIQUE,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS attendance (
                member_id INTEGER NOT NULL,
                date_id INTEGER NOT NULL,
                status TEXT NOT NULL DEFAULT 'Alpa'
                    CHECK (status IN ('Hadir', 'Izin', 'Sakit', 'Alpa')),
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (member_id, date_id),
                FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE,
                FOREIGN KEY (date_id) REFERENCES attendance_dates (id) ON DELETE CASCADE
            );
            """
        )

        member_count = db.execute("SELECT COUNT(*) AS total FROM members").fetchone()["total"]
        date_count = db.execute("SELECT COUNT(*) AS total FROM attendance_dates").fetchone()["total"]

        if member_count == 0 and date_count == 0:
            today = datetime.now(LOCAL_TIMEZONE).date().isoformat()
            db.execute("INSERT INTO attendance_dates (date_value) VALUES (?)", (today,))
            date_id = db.execute("SELECT last_insert_rowid() AS id").fetchone()["id"]
            demo_members = [
                ("Alya Pratama",),
                ("Bagas Ramadhan",),
                ("Citra Lestari",),
                ("Dimas Saputra",),
            ]
            db.executemany("INSERT INTO members (name) VALUES (?)", demo_members)
            member_ids = [row["id"] for row in db.execute("SELECT id FROM members ORDER BY id")]
            demo_statuses = ["Hadir", "Hadir", "Izin", "Sakit"]
            db.executemany(
                "INSERT INTO attendance (member_id, date_id, status) VALUES (?, ?, ?)",
                [(member_id, date_id, demo_statuses[index]) for index, member_id in enumerate(member_ids)],
            )
        elif date_count == 0:
            db.execute("INSERT INTO attendance_dates (date_value) VALUES (?)", (datetime.now(LOCAL_TIMEZONE).date().isoformat(),))
            date_id = db.execute("SELECT last_insert_rowid() AS id").fetchone()["id"]
            db.execute(
                "INSERT INTO attendance (member_id, date_id, status) SELECT id, ?, 'Alpa' FROM members",
                (date_id,),
            )


def iso_date_is_valid(value: Any) -> bool:
    if not isinstance(value, str):
        return False
    try:
        datetime.strptime(value, "%Y-%m-%d")
        return True
    except ValueError:
        return False


def clean_name(value: Any) -> str:
    return " ".join(str(value or "").strip().split())


def error(message: str, status_code: int = 400):
    return jsonify({"ok": False, "error": message}), status_code


def row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    return {key: row[key] for key in row.keys()}


def get_dates(db: sqlite3.Connection) -> list[dict[str, Any]]:
    rows = db.execute(
        "SELECT id, date_value, created_at FROM attendance_dates ORDER BY date_value DESC"
    ).fetchall()
    return [row_to_dict(row) for row in rows]


def get_members(db: sqlite3.Connection) -> list[dict[str, Any]]:
    rows = db.execute("SELECT id, name, created_at FROM members ORDER BY name COLLATE NOCASE").fetchall()
    return [row_to_dict(row) for row in rows]


def dashboard_data(date_id: int | None = None) -> dict[str, Any]:
    with get_db() as db:
        dates = get_dates(db)
        members = get_members(db)
        active_id = date_id if date_id and any(item["id"] == date_id for item in dates) else (dates[0]["id"] if dates else None)
        active_date = next((item for item in dates if item["id"] == active_id), None)

        rows: list[dict[str, Any]] = []
        if active_id:
            attendance_rows = db.execute(
                """
                SELECT m.id, m.name, COALESCE(a.status, 'Alpa') AS status, a.updated_at
                FROM members m
                LEFT JOIN attendance a ON a.member_id = m.id AND a.date_id = ?
                ORDER BY m.name COLLATE NOCASE
                """,
                (active_id,),
            ).fetchall()
            rows = [row_to_dict(row) for row in attendance_rows]

        summary = {status.lower(): sum(1 for row in rows if row["status"] == status) for status in STATUSES}
        summary["total"] = len(rows)
        return {
            "ok": True,
            "active_date": active_date,
            "dates": dates,
            "members": members,
            "rows": rows,
            "summary": summary,
        }


@app.get("/")
def index():
    init_db()
    return render_template("index.html")


@app.get("/manus-routes.json")
def route_manifest():
    return jsonify({"routes": [{"path": "/", "title": "Dashboard Absensi"}]})


@app.get("/api/health")
def health():
    return jsonify({"ok": True, "service": "absensiku", "database": str(DB_PATH.name)})


@app.get("/api/dashboard")
def dashboard():
    init_db()
    raw_date_id = request.args.get("date_id", type=int)
    return jsonify(dashboard_data(raw_date_id))


@app.post("/api/members")
def create_member():
    payload = request.get_json(silent=True) or {}
    name = clean_name(payload.get("name"))
    if len(name) < 2:
        return error("Nama minimal 2 karakter.")
    if len(name) > 80:
        return error("Nama maksimal 80 karakter.")

    try:
        with get_db() as db:
            db.execute("INSERT INTO members (name) VALUES (?)", (name,))
            member_id = db.execute("SELECT last_insert_rowid() AS id").fetchone()["id"]
            db.execute(
                "INSERT INTO attendance (member_id, date_id, status) SELECT ?, id, 'Alpa' FROM attendance_dates",
                (member_id,),
            )
    except sqlite3.IntegrityError:
        return error("Nama tersebut sudah ada.", 409)
    return jsonify({"ok": True, "message": "Anggota berhasil ditambahkan.", "id": member_id}), 201


@app.put("/api/members/<int:member_id>")
def update_member(member_id: int):
    payload = request.get_json(silent=True) or {}
    name = clean_name(payload.get("name"))
    if len(name) < 2:
        return error("Nama minimal 2 karakter.")
    if len(name) > 80:
        return error("Nama maksimal 80 karakter.")

    try:
        with get_db() as db:
            cursor = db.execute("UPDATE members SET name = ? WHERE id = ?", (name, member_id))
            if cursor.rowcount == 0:
                return error("Anggota tidak ditemukan.", 404)
    except sqlite3.IntegrityError:
        return error("Nama tersebut sudah ada.", 409)
    return jsonify({"ok": True, "message": "Nama anggota diperbarui."})


@app.delete("/api/members/<int:member_id>")
def delete_member(member_id: int):
    with get_db() as db:
        cursor = db.execute("DELETE FROM members WHERE id = ?", (member_id,))
        if cursor.rowcount == 0:
            return error("Anggota tidak ditemukan.", 404)
    return jsonify({"ok": True, "message": "Anggota dihapus."})


@app.post("/api/dates")
def create_date():
    payload = request.get_json(silent=True) or {}
    value = payload.get("date")
    if not iso_date_is_valid(value):
        return error("Tanggal harus valid dan menggunakan format kalender.")

    try:
        with get_db() as db:
            db.execute("INSERT INTO attendance_dates (date_value) VALUES (?)", (value,))
            date_id = db.execute("SELECT last_insert_rowid() AS id").fetchone()["id"]
            db.execute(
                "INSERT INTO attendance (member_id, date_id, status) SELECT id, ?, 'Alpa' FROM members",
                (date_id,),
            )
    except sqlite3.IntegrityError:
        return error("Tanggal tersebut sudah ada.", 409)
    return jsonify({"ok": True, "message": "Tanggal berhasil ditambahkan.", "id": date_id}), 201


@app.delete("/api/dates/<int:date_id>")
def delete_date(date_id: int):
    with get_db() as db:
        cursor = db.execute("DELETE FROM attendance_dates WHERE id = ?", (date_id,))
        if cursor.rowcount == 0:
            return error("Tanggal tidak ditemukan.", 404)
    return jsonify({"ok": True, "message": "Tanggal dihapus."})


@app.patch("/api/attendance")
def update_attendance():
    payload = request.get_json(silent=True) or {}
    member_id = payload.get("member_id")
    date_id = payload.get("date_id")
    status = payload.get("status")
    if not isinstance(member_id, int) or not isinstance(date_id, int):
        return error("Anggota dan tanggal wajib dipilih.")
    if status not in STATUSES:
        return error("Status kehadiran tidak valid.")

    with get_db() as db:
        exists = db.execute(
            "SELECT 1 FROM members WHERE id = ? UNION ALL SELECT 1 FROM attendance_dates WHERE id = ?",
            (member_id, date_id),
        ).fetchall()
        if len(exists) != 2:
            return error("Anggota atau tanggal tidak ditemukan.", 404)
        db.execute(
            """
            INSERT INTO attendance (member_id, date_id, status, updated_at)
            VALUES (?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(member_id, date_id) DO UPDATE SET
                status = excluded.status,
                updated_at = CURRENT_TIMESTAMP
            """,
            (member_id, date_id, status),
        )
    return jsonify({"ok": True, "message": "Status kehadiran disimpan."})


@app.errorhandler(404)
def not_found(_exception):
    if request.path.startswith("/api/"):
        return error("Endpoint tidak ditemukan.", 404)
    return render_template("index.html"), 404


init_db()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 3000)), debug=True)
