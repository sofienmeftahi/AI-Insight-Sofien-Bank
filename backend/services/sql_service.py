import csv
import os
import re
import pyodbc
from typing import Any, Dict, List, Optional, Set, Tuple

from dotenv import load_dotenv

from services.llm_service import LLMService

load_dotenv()


class SQLService:
    def __init__(self) -> None:
        self.connection_string = self._build_connection_string()
        self.last_plan: Dict[str, Any] = {}
        self._llm = LLMService()

    @staticmethod
    def _build_connection_string() -> str:
        """
        Build Microsoft Fabric connection string from .env.
        """
        driver = os.getenv("FABRIC_DRIVER", "{ODBC Driver 18 for SQL Server}")
        server = os.getenv("FABRIC_SQL_ENDPOINT")
        database = os.getenv("FABRIC_DATABASE")
        username = os.getenv("FABRIC_USERNAME")
        password = os.getenv("FABRIC_PASSWORD")
        
        if not server or not database:
            # We don't raise here to allow the service to initialize, but it will fail on connect
            return ""

        conn_str = f"Driver={driver};Server={server};Database={database};Encrypt=yes;TrustServerCertificate=no;"
        
        if username and password:
            conn_str += f"UID={username};PWD={password};Authentication=ActiveDirectoryPassword;"
        else:
            conn_str += "Authentication=ActiveDirectoryInteractive;"
            
        return conn_str

    def connect(self) -> pyodbc.Connection:
        return pyodbc.connect(self.connection_string, timeout=30)

    @staticmethod
    def _extract_top_n(question_lower: str) -> Optional[int]:
        # Handles: "top 10", "top-10", "top10", "top   20"
        compact = re.sub(r"\s+", " ", question_lower)
        patterns = [
            r"\btop\s*-\s*(\d+)",
            r"\btop\s*(\d+)",
        ]
        for pattern in patterns:
            match = re.search(pattern, compact)
            if match:
                value = int(match.group(1))
                if 1 <= value <= 1000:
                    return value
        # Ranking intent without explicit number.
        if re.search(r"\b(first|highest|best|top)\b", compact):
            return 1
        return None

    @staticmethod
    def _extract_year(question_lower: str) -> Optional[int]:
        # Handles "in 2016", "for 2017", "year 2018"
        match = re.search(r"\b(19\d{2}|20\d{2})\b", question_lower)
        if match:
            return int(match.group(1))
        return None

    @staticmethod
    def _extract_years(question_lower: str) -> List[int]:
        years = [int(match) for match in re.findall(r"\b(19\d{2}|20\d{2})\b", question_lower)]
        if not years:
            return []
        return sorted(set(years))

    @staticmethod
    def _extract_year_range(question_lower: str) -> Optional[Tuple[int, int]]:
        match = re.search(r"\b(?:from|between)\s+(19\d{2}|20\d{2})\s+(?:to|and)\s+(19\d{2}|20\d{2})\b", question_lower)
        if not match:
            return None
        y1, y2 = int(match.group(1)), int(match.group(2))
        return min(y1, y2), max(y1, y2)

    def build_sql_with_plan(self, question: str) -> Dict[str, Any]:
        q = question.lower().strip()
        top_n = self._extract_top_n(q)
        year_filter = self._extract_year(q)
        explicit_years = self._extract_years(q)
        year_range = self._extract_year_range(q)
        
        time_related = bool(year_filter or year_range or explicit_years or 
                           any(k in q for k in ["month", "quarter", "trend", "over time"]))

        sql_text = self._llm.generate_sql(question)
        
        plan = {
            "sql": sql_text,
            "time_related": time_related,
            "confidence": "high",
            "warnings": [],
            "assumptions": [],
            "topN": top_n,
        }
        self.last_plan = plan
        return plan

    def validate_sql_against_schema(self, sql: str) -> Tuple[bool, List[str]]:
        # Simplified validation for T-SQL - just ensure it's a SELECT
        if not sql.strip().lower().startswith("select"):
            return False, ["SQL must start with SELECT"]
        return True, []

    def build_sql(self, question: str) -> Tuple[str, bool]:
        plan = self.build_sql_with_plan(question)
        return plan["sql"], plan["time_related"]

    @staticmethod
    def sql_is_safe(sql: str) -> bool:
        normalized = sql.strip().lower()
        # Basic SQL injection prevention
        forbidden = [" insert ", " update ", " delete ", " drop ", " alter ", " truncate ", " exec "]
        # Sensitive tables protection
        sensitive_tables = ["users", "sessions", "sys.", "information_schema"]
        
        if not normalized.startswith("select"):
            return False
            
        padded = f" {normalized} "
        
        # Check for forbidden commands
        if any(token in padded for token in forbidden):
            return False
            
        # Check for sensitive tables
        if any(table in normalized for table in sensitive_tables):
            print(f"SECURITY ALERT: Blocked query attempting to access sensitive data: {sql}")
            return False
            
        return True

    def run_query(self, sql: str) -> List[Dict[str, Any]]:
        with self.connect() as conn:
            cursor = conn.cursor()
            cursor.execute(sql)
            columns = [column[0] for column in cursor.description]
            rows = cursor.fetchall()
            return [dict(zip(columns, row)) for row in rows]
