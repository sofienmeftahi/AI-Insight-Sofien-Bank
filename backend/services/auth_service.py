import os
import re
import pyodbc
import uuid
from typing import Any, Dict, Optional

from passlib.context import CryptContext


class AuthService:
    def __init__(self) -> None:
        self.connection_string = self._build_connection_string()
        # Use pbkdf2_sha256 as default to avoid bcrypt 72-byte limitations.
        # Keep bcrypt variants for backward compatibility with existing hashes.
        self.pwd_context = CryptContext(
            schemes=["pbkdf2_sha256", "bcrypt_sha256", "bcrypt"],
            deprecated="auto",
        )
        self._init_db()

    @staticmethod
    def _build_connection_string() -> str:
        driver = os.getenv("FABRIC_DRIVER", "{ODBC Driver 18 for SQL Server}")
        # Use specific AUTH endpoint if available, otherwise fallback to main FABRIC endpoint
        server = os.getenv("AUTH_FABRIC_ENDPOINT") or os.getenv("FABRIC_SQL_ENDPOINT")
        database = os.getenv("AUTH_FABRIC_DATABASE") or os.getenv("FABRIC_DATABASE")
        username = os.getenv("FABRIC_USERNAME")
        password = os.getenv("FABRIC_PASSWORD")

        if not server or not database:
            return ""

        conn_str = f"Driver={driver};Server={server};Database={database};Encrypt=yes;TrustServerCertificate=no;"
        
        if username and password:
            conn_str += f"UID={username};PWD={password};Authentication=ActiveDirectoryPassword;"
        else:
            conn_str += "Authentication=ActiveDirectoryInteractive;"
            
        return conn_str

    def _get_connection(self) -> pyodbc.Connection:
        return pyodbc.connect(self.connection_string, timeout=30)

    def _init_db(self) -> None:
        try:
            with self._get_connection() as conn:
                cursor = conn.cursor()
                
                # Helper to create table if it doesn't exist
                def create_table_if_needed(name, sql):
                    try:
                        # Check existence using sys.tables which is more reliable in Fabric Warehouse
                        cursor.execute(f"SELECT 1 FROM sys.tables WHERE name = '{name}'")
                        if not cursor.fetchone():
                            print(f"Creating table '{name}'...")
                            cursor.execute(sql)
                            conn.commit()
                            print(f"Table '{name}' created successfully.")
                        else:
                            print(f"Table '{name}' already exists.")
                    except pyodbc.Error as e:
                        print(f"Error checking/creating table '{name}': {e}")

                # Users table
                create_table_if_needed("users", """
                    CREATE TABLE users (
                        id VARCHAR(255),
                        full_name VARCHAR(255),
                        email VARCHAR(255),
                        password_hash VARCHAR(MAX),
                        job_role VARCHAR(255)
                    )
                """)

                # Sessions table
                # Fabric Warehouse requires DATETIME2 with precision instead of DATETIME
                create_table_if_needed("sessions", """
                    CREATE TABLE sessions (
                        token VARCHAR(255),
                        user_id VARCHAR(255),
                        created_at DATETIME2(6)
                    )
                """)
        except pyodbc.Error as e:
            print(f"Failed to connect to database for initialization: {e}")

    def _normalize_email(self, email: str) -> str:
        return email.strip().lower()

    def _validate_email(self, email: str) -> None:
        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
            raise ValueError("Please enter a valid email address.")

    def _validate_password(self, password: str) -> None:
        if len(password) < 8:
            raise ValueError("Password must be at least 8 characters.")

    def _user_row_to_dict(self, row: Any) -> Dict[str, Any]:
        # pyodbc.Row allows attribute access or index access
        # Since we use specific SELECT queries, we can map them
        return {
            "id": row[0],
            "fullName": row[1],
            "email": row[2],
            "jobRole": row[3],
        }

    def signup(self, full_name: str, email: str, password: str, job_role: str) -> Dict[str, Any]:
        normalized_email = self._normalize_email(email)
        self._validate_email(normalized_email)
        self._validate_password(password)
        password_hash = self.pwd_context.hash(password)
        
        user_id = str(uuid.uuid4())
        try:
            with self._get_connection() as conn:
                cursor = conn.cursor()
                # Check if email already exists since we removed the UNIQUE constraint for compatibility
                print(f"Checking if email {normalized_email} exists...")
                cursor.execute("SELECT id FROM users WHERE email = ?", (normalized_email,))
                if cursor.fetchone():
                    print(f"Email {normalized_email} already registered.")
                    raise ValueError("Email is already registered.")

                print(f"Inserting new user {full_name} with ID {user_id}...")
                cursor.execute(
                    """
                    INSERT INTO users (id, full_name, email, password_hash, job_role)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (user_id, full_name.strip(), normalized_email, password_hash, job_role.strip()),
                )
                conn.commit()
                print("User inserted successfully.")
                
                token = self._create_session(conn, user_id)
                print(f"Session created with token {token}.")
                cursor.execute("SELECT id, full_name, email, job_role FROM users WHERE id = ?", (user_id,))
                user = cursor.fetchone()
                if not user:
                    print("User creation failed: Fetching user returned None.")
                    raise ValueError("User creation failed.")
                return {"token": token, "user": self._user_row_to_dict(user)}
        except pyodbc.Error as exc:
            print(f"Database error during signup: {exc}")
            raise ValueError(f"Database error: {str(exc)}") from exc

    def _create_session(self, conn: pyodbc.Connection, user_id: str) -> str:
        token = uuid.uuid4().hex
        cursor = conn.cursor()
        # Use GETDATE() directly in INSERT since DEFAULT is not supported in Fabric
        cursor.execute("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, GETDATE())", (token, user_id))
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
            if not user or not self.pwd_context.verify(password, user[4]): # password_hash is at index 4
                raise ValueError("Invalid email or password.")

            token = self._create_session(conn, str(user[0])) # id is at index 0
            return {
                "token": token,
                "user": {
                    "id": user[0],
                    "fullName": user[1],
                    "email": user[2],
                    "jobRole": user[3],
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
            conn.close()
