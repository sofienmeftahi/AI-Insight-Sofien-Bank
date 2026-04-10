import csv
import os
import re
from typing import Any, Dict, List, Optional, Tuple

import pyodbc
from dotenv import load_dotenv

load_dotenv()


class SQLService:
    def __init__(self) -> None:
        self.fabric_server = os.getenv("FABRIC_SERVER", "")
        self.fabric_database = os.getenv("FABRIC_DATABASE", "")
        self.description_fields = self._load_description_fields()
        self._table_name_cache: Dict[str, str] = {}
        self._table_columns_cache: Dict[str, List[str]] = {}
        self.last_plan: Dict[str, Any] = {}

    def _load_description_fields(self) -> List[str]:
        backend_dir = os.path.dirname(os.path.dirname(__file__))
        csv_path = os.path.join(backend_dir, "Description.csv")
        fields: List[str] = []
        if not os.path.exists(csv_path):
            return fields
        try:
            with open(csv_path, "r", encoding="utf-8-sig", newline="") as csvfile:
                reader = csv.DictReader(csvfile)
                for row in reader:
                    raw_field = (row.get("FIELDS") or "").strip()
                    if raw_field:
                        fields.append(raw_field)
        except Exception:
            return []
        return fields

    def _get_sql_driver(self) -> str:
        configured_driver = os.getenv("SQL_ODBC_DRIVER", "").strip()
        if configured_driver:
            return configured_driver

        installed_drivers = [driver.strip() for driver in pyodbc.drivers()]
        for driver in ("ODBC Driver 18 for SQL Server", "ODBC Driver 17 for SQL Server"):
            if driver in installed_drivers:
                return driver

        raise RuntimeError("No supported SQL Server ODBC driver found.")

    def _build_connection_string(self) -> str:
        driver = self._get_sql_driver()
        return (
            f"DRIVER={{{driver}}};"
            f"SERVER={self.fabric_server};"
            f"DATABASE={self.fabric_database};"
            "Encrypt=yes;"
            "TrustServerCertificate=no;"
            "Authentication=ActiveDirectoryInteractive;"
        )

    def connect(self) -> pyodbc.Connection:
        return pyodbc.connect(self._build_connection_string(), timeout=30)

    def resolve_table_name(self, logical_name: str) -> str:
        cache_key = self._normalize_identifier(logical_name)
        if cache_key in self._table_name_cache:
            return self._table_name_cache[cache_key]
        sql = """
        SELECT TABLE_SCHEMA, TABLE_NAME
        FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_TYPE = 'BASE TABLE'
          AND LOWER(REPLACE(TABLE_NAME, ' ', '_')) = LOWER(?)
        """
        target = logical_name.replace(" ", "_")
        with self.connect() as conn:
            cursor = conn.cursor()
            cursor.execute(sql, target)
            row = cursor.fetchone()
            if row:
                resolved = f"{row[0]}.{row[1]}"
                self._table_name_cache[cache_key] = resolved
                return resolved

            cursor.execute(
                """
                SELECT TOP 1 TABLE_SCHEMA, TABLE_NAME
                FROM INFORMATION_SCHEMA.TABLES
                WHERE TABLE_TYPE = 'BASE TABLE'
                  AND LOWER(REPLACE(TABLE_NAME, ' ', '_')) LIKE '%' + LOWER(?) + '%'
                ORDER BY LEN(TABLE_NAME)
                """,
                target,
            )
            fuzzy = cursor.fetchone()
            if fuzzy:
                resolved = f"{fuzzy[0]}.{fuzzy[1]}"
                self._table_name_cache[cache_key] = resolved
                return resolved
        self._table_name_cache[cache_key] = logical_name
        return logical_name

    @staticmethod
    def _normalize_identifier(name: str) -> str:
        return "".join(ch for ch in name.lower() if ch.isalnum())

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
    def _extract_year_range(question_lower: str) -> Optional[Tuple[int, int]]:
        match = re.search(r"\b(?:from|between)\s+(19\d{2}|20\d{2})\s+(?:to|and)\s+(19\d{2}|20\d{2})\b", question_lower)
        if not match:
            return None
        y1, y2 = int(match.group(1)), int(match.group(2))
        return min(y1, y2), max(y1, y2)

    @staticmethod
    def _split_table_name(table_name: str) -> Tuple[str, str]:
        if "." in table_name:
            schema, table = table_name.split(".", 1)
            return schema, table
        return "dbo", table_name

    def get_table_columns(self, table_name: str) -> List[str]:
        if table_name in self._table_columns_cache:
            return self._table_columns_cache[table_name]
        schema, table = self._split_table_name(table_name)
        sql = """
        SELECT COLUMN_NAME
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
        """
        with self.connect() as conn:
            cursor = conn.cursor()
            cursor.execute(sql, schema, table)
            cols = [str(row[0]) for row in cursor.fetchall()]
            self._table_columns_cache[table_name] = cols
            return cols

    def find_column(self, table_name: str, candidates: List[str]) -> Optional[str]:
        columns = self.get_table_columns(table_name)
        normalized_to_real = {self._normalize_identifier(col): col for col in columns}

        for candidate in candidates:
            key = self._normalize_identifier(candidate)
            if key in normalized_to_real:
                return normalized_to_real[key]

        for candidate in candidates:
            key = self._normalize_identifier(candidate)
            for normalized, real in normalized_to_real.items():
                if key in normalized or normalized in key:
                    return real
        return None

    def resolve_semantic_term(self, user_question: str) -> Optional[str]:
        sql = """
        SELECT TOP 1 canonical_column
        FROM description_delta
        WHERE LOWER(?) LIKE '%' + LOWER(term) + '%'
        ORDER BY LEN(term) DESC
        """
        try:
            with self.connect() as conn:
                cursor = conn.cursor()
                cursor.execute(sql, user_question)
                row = cursor.fetchone()
                if row and row[0]:
                    return str(row[0])
        except Exception:
            pass

        # Fallback to local CSV metadata when description_delta is unavailable.
        question_normalized = self._normalize_identifier(user_question)
        if not question_normalized:
            return None
        for field in self.description_fields:
            field_normalized = self._normalize_identifier(field)
            if not field_normalized:
                continue
            if field_normalized in question_normalized or question_normalized in field_normalized:
                return field
        return None

    def detect_group_bys(self, question_lower: str, fact_table: str) -> Tuple[List[str], List[str], bool]:
        group_bys: List[str] = []
        joins: List[str] = []
        time_related = False
        dim_date = self.resolve_table_name("Dim_Date")
        dim_products = self.resolve_table_name("Dim_Products")
        dim_categories = self.resolve_table_name("Dim_Categories")
        dim_customers = self.resolve_table_name("Dim_Customers")
        dim_geography = self.resolve_table_name("Dim_Geography")
        dim_status = self.resolve_table_name("Dim_Status")

        time_tokens = [
            "trend",
            "over time",
            "daily",
            "monthly",
            "date",
            "year",
            "yearly",
            "by year",
            "annual",
            "quarter",
            "quarterly",
            "month",
            "by month",
        ]
        if any(k in question_lower for k in time_tokens):
            fs_date_key = self.find_column(fact_table, ["date_id", "datekey", "date_key"])
            dd_date_key = self.find_column(dim_date, ["date_id", "datekey", "date_key"])
            dd_date_col = self.find_column(dim_date, ["date", "full_date", "calendar_date", "order_date"])
            if fs_date_key and dd_date_key and dd_date_col:
                joins.append(f"LEFT JOIN {dim_date} dd ON fs.[{fs_date_key}] = dd.[{dd_date_key}]")
                # Use the right time grain based on the question to avoid returning one total row.
                if any(k in question_lower for k in ["year", "yearly", "by year", "annual"]):
                    group_bys.append(f"YEAR(TRY_CAST(dd.[{dd_date_col}] AS date)) AS Year")
                elif any(k in question_lower for k in ["quarter", "quarterly"]):
                    group_bys.append(f"DATEPART(QUARTER, TRY_CAST(dd.[{dd_date_col}] AS date)) AS Quarter")
                elif any(k in question_lower for k in ["month", "monthly", "by month"]):
                    group_bys.append(f"FORMAT(TRY_CAST(dd.[{dd_date_col}] AS date), 'yyyy-MM') AS Month")
                else:
                    group_bys.append(f"dd.[{dd_date_col}] AS Date")
            else:
                fs_date_col = self.find_column(
                    fact_table,
                    ["order_date", "orderdate", "shipping_date", "shippingdate", "date", "transaction_date", "transactiondate"],
                )
                if fs_date_col:
                    if any(k in question_lower for k in ["year", "yearly", "by year", "annual"]):
                        group_bys.append(f"YEAR(TRY_CAST(fs.[{fs_date_col}] AS date)) AS Year")
                    elif any(k in question_lower for k in ["quarter", "quarterly"]):
                        group_bys.append(f"DATEPART(QUARTER, TRY_CAST(fs.[{fs_date_col}] AS date)) AS Quarter")
                    elif any(k in question_lower for k in ["month", "monthly", "by month"]):
                        group_bys.append(f"FORMAT(TRY_CAST(fs.[{fs_date_col}] AS date), 'yyyy-MM') AS Month")
                    else:
                        group_bys.append(f"TRY_CAST(fs.[{fs_date_col}] AS date) AS Date")
            time_related = True

        if any(k in question_lower for k in ["region", "geography", "market", "country"]):
            fs_key = self.find_column(fact_table, ["geography_id", "geographykey", "region_id", "location_id"])
            dg_key = self.find_column(dim_geography, ["geography_id", "geographykey", "region_id", "location_id"])
            dg_name = self.find_column(dim_geography, ["region", "country", "market", "geography", "zone"])
            if fs_key and dg_key and dg_name:
                group_bys.append(f"dg.[{dg_name}] AS Region")
                joins.append(f"LEFT JOIN {dim_geography} dg ON fs.[{fs_key}] = dg.[{dg_key}]")
            else:
                fs_region_col = self.find_column(
                    fact_table, ["region", "order_region", "market", "country", "geography"]
                )
                if fs_region_col:
                    group_bys.append(f"fs.[{fs_region_col}] AS Region")

        if any(k in question_lower for k in ["product", "sku"]):
            fs_key = self.find_column(fact_table, ["product_id", "productkey", "sku_id"])
            dp_key = self.find_column(dim_products, ["product_id", "productkey", "sku_id"])
            dp_name = self.find_column(dim_products, ["product_name", "sku", "product"])
            if fs_key and dp_key and dp_name:
                group_bys.append(f"dp.[{dp_name}] AS Product")
                joins.append(f"LEFT JOIN {dim_products} dp ON fs.[{fs_key}] = dp.[{dp_key}]")

        if any(k in question_lower for k in ["customer", "client", "segment"]):
            fs_key = self.find_column(fact_table, ["customer_id", "customerkey", "client_id"])
            dc_key = self.find_column(dim_customers, ["customer_id", "customerkey", "client_id"])
            dc_name = self.find_column(
                dim_customers,
                ["customer_name", "customer", "client_name", "segment", "customer_segment"],
            )
            if fs_key and dc_key and dc_name:
                group_bys.append(f"dc.[{dc_name}] AS Customer")
                joins.append(f"LEFT JOIN {dim_customers} dc ON fs.[{fs_key}] = dc.[{dc_key}]")

        if any(k in question_lower for k in ["status", "late", "on time"]):
            fs_key = self.find_column(fact_table, ["status_id", "statuskey"])
            ds_key = self.find_column(dim_status, ["status_id", "statuskey"])
            ds_name = self.find_column(dim_status, ["status_desc", "status", "delivery_status"])
            if fs_key and ds_key and ds_name:
                group_bys.append(f"ds.[{ds_name}] AS Status")
                joins.append(f"LEFT JOIN {dim_status} ds ON fs.[{fs_key}] = ds.[{ds_key}]")

        if any(k in question_lower for k in ["route", "routes", "lane", "lanes"]):
            route_col = self.find_column(fact_table, ["route", "route_id", "lane", "shipping_route"])
            if route_col:
                group_bys.append(f"fs.[{route_col}] AS Route")

        return group_bys, list(dict.fromkeys(joins)), time_related

    def choose_metric(self, question_lower: str, fact_table: str) -> str:
        revenue_col = self.find_column(fact_table, ["revenue", "sales_amount", "amount", "total_revenue", "sales"])
        cost_col = self.find_column(fact_table, ["cost", "shipping_cost", "total_cost", "order_cost"])
        profit_col = self.find_column(
            fact_table,
            [
                "profit",
                "order_profit",
                "order_profit_per_order",
                "gross_profit",
                "net_profit",
                "total_profit",
                "profit_amount",
                "earning",
                "earnings",
            ],
        )
        delivery_col = self.find_column(fact_table, ["delivery_date", "delivered_date", "actual_delivery_date"])
        promised_col = self.find_column(fact_table, ["promised_date", "expected_delivery_date", "due_date"])
        order_id_col = self.find_column(fact_table, ["order_id", "ordernumber", "sales_order_id"])
        customer_id_col = self.find_column(fact_table, ["customer_id", "customerkey", "client_id"])
        late_score_col = self.find_column(
            fact_table,
            ["late_risk_score", "late_score", "delay_risk", "late_risk"],
        )
        status_text_col = self.find_column(fact_table, ["status", "delivery_status", "shipment_status"])

        if "profit margin" in question_lower:
            if revenue_col and cost_col:
                return (
                    f"AVG((fs.[{revenue_col}] - fs.[{cost_col}]) * 1.0 / NULLIF(fs.[{revenue_col}], 0)) "
                    "AS Profit_Margin"
                )
            if revenue_col and profit_col:
                return f"AVG(fs.[{profit_col}] * 1.0 / NULLIF(fs.[{revenue_col}], 0)) AS Profit_Margin"

        if "late risk" in question_lower and delivery_col and promised_col:
            return f"AVG(CASE WHEN fs.[{delivery_col}] > fs.[{promised_col}] THEN 1.0 ELSE 0.0 END) AS Late_Risk"
        if "late risk" in question_lower and status_text_col:
            return f"AVG(CASE WHEN LOWER(fs.[{status_text_col}]) LIKE '%late%' THEN 1.0 ELSE 0.0 END) AS Late_Risk"
        if any(k in question_lower for k in ["late risk score", "delay score", "late score"]) and late_score_col:
            return f"AVG(fs.[{late_score_col}]) AS Late_Risk_Score"

        if "order frequency" in question_lower and order_id_col and customer_id_col:
            return (
                f"COUNT(DISTINCT fs.[{order_id_col}]) * 1.0 / NULLIF(COUNT(DISTINCT fs.[{customer_id_col}]), 0) "
                "AS Order_Frequency"
            )

        if re.search(r"\b(revenue|sales)\b", question_lower) and revenue_col:
            return f"SUM(fs.[{revenue_col}]) AS Total_Revenue"
        if "profit" in question_lower:
            if profit_col:
                return f"SUM(fs.[{profit_col}]) AS Total_Profit"
            if revenue_col and cost_col:
                return f"SUM(fs.[{revenue_col}] - fs.[{cost_col}]) AS Total_Profit"

        semantic_match = self.resolve_semantic_term(question_lower)
        if semantic_match:
            semantic_col = self.find_column(fact_table, [semantic_match])
            if semantic_col:
                alias = semantic_col.replace(".", "_").replace(" ", "_")
                if any(k in question_lower for k in ["total", "sum"]):
                    return f"SUM(fs.[{semantic_col}]) AS {alias}"
                if re.search(r"\b(count|how many|number of)\b", question_lower):
                    return f"COUNT(fs.[{semantic_col}]) AS {alias}_Count"
                if re.search(r"\b(top|highest|best|first|sales|revenue)\b", question_lower):
                    return f"SUM(fs.[{semantic_col}]) AS {alias}"
                return f"AVG(fs.[{semantic_col}]) AS {alias}"

        if revenue_col:
            return f"SUM(fs.[{revenue_col}]) AS Total_Revenue"
        return "COUNT_BIG(1) AS Total_Rows"

    @staticmethod
    def _compute_confidence(metric: str, group_bys: List[str], joins: List[str], question_lower: str) -> Tuple[str, List[str], List[str]]:
        score = 100
        warnings: List[str] = []
        assumptions: List[str] = []
        if metric.endswith("Total_Rows"):
            score -= 35
            warnings.append("Metric fallback to row count due to ambiguous business metric.")
            assumptions.append("Interpreted request as row-volume instead of a specific KPI.")
        if "top" in question_lower and not group_bys:
            score -= 40
            warnings.append("Ranking intent detected without resolved grouping dimension.")
        if any(tok in question_lower for tok in ["by", "per"]) and not group_bys:
            score -= 25
            warnings.append("Grouping phrase detected but no dimension resolved from schema.")
        if any(tok in question_lower for tok in ["region", "product", "customer", "status", "route"]) and not joins:
            score -= 15
            assumptions.append("Dimension join path could not be resolved confidently.")
        if score >= 80:
            return "high", warnings, assumptions
        if score >= 55:
            return "medium", warnings, assumptions
        return "low", warnings, assumptions

    def suggest_group_dimensions(self, fact_table: str, limit: int = 5) -> List[str]:
        columns = self.get_table_columns(fact_table)
        tokens = ("region", "country", "product", "sku", "customer", "status", "route", "date", "month", "year")
        return [col for col in columns if any(tok in self._normalize_identifier(col) for tok in tokens)][:limit]

    def build_sql_with_plan(self, question: str) -> Dict[str, Any]:
        q = question.lower().strip()
        fact_table = self.resolve_table_name("Fact_Sales")
        metric = self.choose_metric(q, fact_table)
        group_bys, joins, time_related = self.detect_group_bys(q, fact_table)
        top_n = self._extract_top_n(q)
        year_filter = self._extract_year(q)
        year_range = self._extract_year_range(q)
        where_clauses: List[str] = []

        if year_filter or year_range:
            fact_date_col = self.find_column(
                fact_table,
                [
                    "order date (dateorders)",
                    "shipping date (dateorders)",
                    "order_date",
                    "shipping_date",
                    "date",
                    "transaction_date",
                ],
            )
            if fact_date_col:
                if year_range:
                    where_clauses.append(
                        f"YEAR(TRY_CAST(fs.[{fact_date_col}] AS date)) BETWEEN {year_range[0]} AND {year_range[1]}"
                    )
                else:
                    where_clauses.append(f"YEAR(TRY_CAST(fs.[{fact_date_col}] AS date)) = {year_filter}")

        select_parts = group_bys + [metric]
        group_by_raw = [re.sub(r"\s+AS\s+[A-Za-z_][A-Za-z0-9_]*\s*$", "", part, flags=re.IGNORECASE) for part in group_bys]
        if top_n and group_bys:
            sql_lines = ["SELECT", f"  TOP {top_n} " + ",\n  ".join(select_parts), f"FROM {fact_table} fs"]
        else:
            sql_lines = ["SELECT", "  " + ",\n  ".join(select_parts), f"FROM {fact_table} fs"]
        sql_lines.extend(joins)
        if where_clauses:
            sql_lines.append("WHERE " + " AND ".join(where_clauses))
        if group_by_raw:
            sql_lines.append("GROUP BY " + ", ".join(group_by_raw))
        metric_alias = metric.split(" AS ")[-1] if " AS " in metric else None
        if top_n and group_bys and metric_alias:
            sql_lines.append(f"ORDER BY {metric_alias} DESC")
        else:
            sql_lines.append("ORDER BY 1")
        sql_text = "\n".join(sql_lines)
        confidence, warnings, assumptions = self._compute_confidence(metric, group_bys, joins, q)
        plan = {
            "sql": sql_text,
            "time_related": time_related,
            "confidence": confidence,
            "warnings": warnings,
            "assumptions": assumptions,
            "metric": metric_alias or metric,
            "groupBy": [part.split(" AS ")[-1] if " AS " in part else part for part in group_bys],
            "topN": top_n,
            "suggestedDimensions": self.suggest_group_dimensions(fact_table),
        }
        self.last_plan = plan
        return plan

    def build_sql(self, question: str) -> Tuple[str, bool]:
        plan = self.build_sql_with_plan(question)
        return plan["sql"], plan["time_related"]

    @staticmethod
    def sql_is_safe(sql: str) -> bool:
        normalized = sql.strip().lower()
        forbidden = [" insert ", " update ", " delete ", " drop ", " alter ", " truncate ", " exec "]
        if not normalized.startswith("select"):
            return False
        padded = f" {normalized} "
        return not any(token in padded for token in forbidden)

    def run_query(self, sql: str) -> List[Dict[str, Any]]:
        with self.connect() as conn:
            cursor = conn.cursor()
            cursor.execute(sql)
            cols = [col[0] for col in cursor.description]
            rows = cursor.fetchall()
        return [dict(zip(cols, row)) for row in rows]
