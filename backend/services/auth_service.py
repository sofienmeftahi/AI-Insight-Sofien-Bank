import os
import re
import sqlite3
import uuid
from typing import Any, Dict, Optional

from passlib.context import CryptContext


class AuthService:
    def __init__(self) -> None:
        backend_dir = os.path.dirname(os.path.dirname(__file__))
        self.db_path = os.path.join(backend_dir, "auth.db")
        # Use pbkdf2_sha256 as default to avoid bcrypt 72-byte limitations.
        # Keep bcrypt variants for backward compatibility with existing hashes.
        self.pwd_context = CryptContext(
            schemes=["pbkdf2_sha256", "bcrypt_sha256", "bcrypt"],
            deprecated="auto",
        )
        self._init_db()

    def _get_connection(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self.db_path)
        connection.row_factory = sqlite3.Row
        return connection

    def _init_db(self) -> None:
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    full_name TEXT NOT NULL,
                    email TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    job_role TEXT NOT NULL
                )
                """
            )
            cursor.execute(
                """
                CREATE TABLE IF NOT EXISTS sessions (
                    token TEXT PRIMARY KEY,
                    user_id INTEGER NOT NULL,
                    created_at TEXT NOT NULL DEFAULT (datetime('now')),
                    FOREIGN KEY(user_id) REFERENCES users(id)
                )
                """
            )
            conn.commit()

    def _normalize_email(self, email: str) -> str:
        return email.strip().lower()

    def _validate_email(self, email: str) -> None:
        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
            raise ValueError("Please enter a valid email address.")

    def _validate_password(self, password: str) -> None:
        if len(password) < 8:
            raise ValueError("Password must be at least 8 characters.")

    def _user_row_to_dict(self, row: sqlite3.Row) -> Dict[str, Any]:
        return {
            "id": row["id"],
            "fullName": row["full_name"],
            "email": row["email"],
            "jobRole": row["job_role"],
        }

    def signup(self, full_name: str, email: str, password: str, job_role: str) -> Dict[str, Any]:
        normalized_email = self._normalize_email(email)
        self._validate_email(normalized_email)
        self._validate_password(password)
        password_hash = self.pwd_context.hash(password)
        try:
            with self._get_connection() as conn:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    INSERT INTO users (full_name, email, password_hash, job_role)
                    VALUES (?, ?, ?, ?)
                    """,
                    (full_name.strip(), normalized_email, password_hash, job_role.strip()),
                )
                conn.commit()
                user_id = cursor.lastrowid
                token = self._create_session(conn, user_id)
                cursor.execute("SELECT id, full_name, email, job_role FROM users WHERE id = ?", (user_id,))
                user = cursor.fetchone()
                if not user:
                    raise ValueError("User creation failed.")
                return {"token": token, "user": self._user_row_to_dict(user)}
        except sqlite3.IntegrityError as exc:
            raise ValueError("Email is already registered.") from exc

    def _create_session(self, conn: sqlite3.Connection, user_id: int) -> str:
        token = uuid.uuid4().hex
        cursor = conn.cursor()
        cursor.execute("INSERT INTO sessions (token, user_id) VALUES (?, ?)", (token, user_id))
        conn.commit()
        return token

    def login(self, email: str, password: str) -> Dict[str, Any]:
        normalized_email = self._normalize_email(email)
        self._validate_email(normalized_email)
        self._validate_password(password)
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT id, full_name, email, job_role, password_hash FROM users WHERE email = ?",
                (normalized_email,),
            )
            user = cursor.fetchone()
            if not user or not self.pwd_context.verify(password, user["password_hash"]):
                raise ValueError("Invalid email or password.")

            token = self._create_session(conn, int(user["id"]))
            return {
                "token": token,
                "user": {
                    "id": user["id"],
                    "fullName": user["full_name"],
                    "email": user["email"],
                    "jobRole": user["job_role"],
                },
            }

    def get_user_by_token(self, token: str) -> Optional[Dict[str, Any]]:
        clean_token = token.strip()
        if not clean_token:
            return None
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                """
                SELECT u.id, u.full_name, u.email, u.job_role
                FROM sessions s
                INNER JOIN users u ON u.id = s.user_id
                WHERE s.token = ?
                """,
                (clean_token,),
            )
            user = cursor.fetchone()
            if not user:
                return None
            return self._user_row_to_dict(user)

    def logout(self, token: str) -> None:
        clean_token = token.strip()
        if not clean_token:
            return
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM sessions WHERE token = ?", (clean_token,))
            conn.commit()
