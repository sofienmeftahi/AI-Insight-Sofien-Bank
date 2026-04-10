import re
from typing import Any, Dict, List, Optional, Tuple

from services.sql_service import SQLService


class AnalyticsBuilderService:
    def __init__(self) -> None:
        self.sql_service = SQLService()
        self._join_cache: Dict[Tuple[str, str], Optional[Tuple[str, str]]] = {}

    @staticmethod
    def _split_table_name(table_name: str) -> Tuple[str, str]:
        if "." in table_name:
            schema, table = table_name.split(".", 1)
            return schema, table
        return "dbo", table_name

    @staticmethod
    def _quote(identifier: str) -> str:
        return f"[{identifier}]"

    @staticmethod
    def _normalize(name: str) -> str:
        return "".join(ch for ch in name.lower() if ch.isalnum())

    @staticmethod
    def _safe_alias(name: str) -> str:
        return re.sub(r"[^a-zA-Z0-9_]", "_", name)

    def _is_technical_numeric(self, column_name: str) -> bool:
        key = self._normalize(column_name)
        return key.endswith("id") or key.endswith("key") or key in {
            "datekey",
            "customerid",
            "productid",
            "geokey",
            "statuskey",
            "categoryid",
            "departmentid",
        }

    def _is_time_dimension_column(self, table_name: str, column_name: str) -> bool:
        table_norm = self._normalize(table_name)
        col_norm = self._normalize(column_name)
        if "dimdate" in table_norm:
            return True
        time_tokens = ["date", "year", "month", "quarter", "week", "day", "calendar"]
        return any(token in col_norm for token in time_tokens)

    def _resolve_fact_column_fallback(self, target_column: str, fact_columns: List[str]) -> Optional[str]:
        target_norm = self._normalize(target_column)
        fact_norm_map = {self._normalize(col): col for col in fact_columns}
        if target_norm in fact_norm_map:
            return fact_norm_map[target_norm]
        return None

    @staticmethod
    def _is_date_type(sql_type: str) -> bool:
        return sql_type in {"date", "datetime", "datetime2", "smalldatetime", "datetimeoffset", "time"}

    def _find_fact_date_column(self, fact_columns: List[Dict[str, str]]) -> Optional[str]:
        preferred = [
            "order date (dateorders)",
            "shipping date (dateorders)",
            "orderdate",
            "shippingdate",
            "date",
            "transactiondate",
        ]
        normalized = {self._normalize(col["column"]): col["column"] for col in fact_columns}
        for item in preferred:
            key = self._normalize(item)
            if key in normalized:
                return normalized[key]
        for col in fact_columns:
            if self._is_date_type(col["type"]):
                return col["column"]
        for col in fact_columns:
            if "date" in self._normalize(col["column"]):
                return col["column"]
        return None

    def _infer_semantic_group(self, column_name: str) -> str:
        key = self._normalize(column_name)
        if key.startswith("customer"):
            return "dbo.dim_customers"
        if key.startswith("product") or key.startswith("category") or key.startswith("department"):
            if key.startswith("category") or key.startswith("department"):
                return "dbo.dim_categories"
            return "dbo.dim_products"
        if key.startswith("ordercity") or key.startswith("ordercountry") or key.startswith("orderregion"):
            return "dbo.dim_geography"
        if key.startswith("market") or key.startswith("latitude") or key.startswith("longitude"):
            return "dbo.dim_geography"
        if key.startswith("delivery") or key.startswith("shipping") or key.startswith("late") or key.startswith("status"):
            return "dbo.dim_status"
        if "date" in key or "year" in key or "month" in key or "quarter" in key:
            return "dbo.dim_date"
        return "dbo.fact_sales"

    def _get_columns_with_types(self, table_name: str) -> List[Dict[str, str]]:
        schema, table = self._split_table_name(table_name)
        sql = """
        SELECT COLUMN_NAME, DATA_TYPE
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE LOWER(TABLE_SCHEMA) = LOWER(?) AND LOWER(TABLE_NAME) = LOWER(?)
        ORDER BY ORDINAL_POSITION
        """
        with self.sql_service.connect() as conn:
            cursor = conn.cursor()
            cursor.execute(sql, schema, table)
            rows = cursor.fetchall()
        return [{"column": str(r[0]), "type": str(r[1]).lower()} for r in rows]

    def _discover_dim_tables(self) -> List[str]:
        sql = """
        SELECT TABLE_SCHEMA, TABLE_NAME
        FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_TYPE = 'BASE TABLE'
          AND TABLE_NAME LIKE 'Dim[_]%'
        ORDER BY TABLE_NAME
        """
        with self.sql_service.connect() as conn:
            cursor = conn.cursor()
            cursor.execute(sql)
            rows = cursor.fetchall()
        return [f"{row[0]}.{row[1]}" for row in rows]

    def get_fields(self) -> Dict[str, Any]:
        fact_table = self.sql_service.resolve_table_name("Fact_Sales")
        table_sql = """
        SELECT TABLE_SCHEMA, TABLE_NAME
        FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_TYPE = 'BASE TABLE'
          AND (
            LOWER(TABLE_NAME) LIKE 'fact[_]%'
            OR LOWER(TABLE_NAME) LIKE 'dim[_]%'
            OR LOWER(TABLE_NAME) = LOWER(?)
          )
        ORDER BY TABLE_SCHEMA, TABLE_NAME
        """
        with self.sql_service.connect() as conn:
            cursor = conn.cursor()
            cursor.execute(table_sql, self._split_table_name(fact_table)[1])
            table_rows = cursor.fetchall()

        table_names = [f"{row[0]}.{row[1]}" for row in table_rows]
        if not table_names:
            table_names = [fact_table]

        if fact_table not in table_names:
            fact_candidates = [name for name in table_names if "fact" in self._normalize(name)]
            if fact_candidates:
                fact_table = fact_candidates[0]
            else:
                fact_table = table_names[0]

        numeric_types = {
            "tinyint",
            "smallint",
            "int",
            "bigint",
            "decimal",
            "numeric",
            "float",
            "real",
            "money",
            "smallmoney",
        }
        measures: List[Dict[str, str]] = []
        dimensions: List[Dict[str, str]] = []
        tables: List[Dict[str, Any]] = []
        fact_columns = self._get_columns_with_types(fact_table)
        for table_name in table_names:
            cols = self._get_columns_with_types(table_name)
            table_columns: List[Dict[str, Any]] = []
            joinable = table_name == fact_table or self._find_join_key(fact_table, table_name) is not None
            for col in cols:
                field_id = f"{table_name}.{col['column']}"
                is_numeric = col["type"] in numeric_types
                # Keep technical numeric keys out of measure bucket.
                is_time_dimension = self._is_time_dimension_column(table_name, col["column"])
                kind = (
                    "measure"
                    if (is_numeric and not self._is_technical_numeric(col["column"]) and not is_time_dimension)
                    else "dimension"
                )
                table_columns.append(
                    {
                        "column": col["column"],
                        "type": col["type"],
                        "id": field_id,
                        "kind": kind,
                        "queryable": joinable,
                    }
                )
                item = {"id": field_id, "table": table_name, "column": col["column"], "type": col["type"]}
                if kind == "measure":
                    measures.append(item)
                else:
                    dimensions.append(item)
            if table_columns:
                tables.append({"name": table_name, "columns": table_columns})

        # Add derived date dimensions from fact date column (always queryable).
        fact_date_col = self._find_fact_date_column(fact_columns)
        if fact_date_col:
            derived_specs = [
                ("year", "Year"),
                ("monthname", "MonthName"),
                ("month", "Month"),
                ("quarter", "Quarter"),
            ]
            date_table_name = "dbo.dim_date"
            existing_date_table = next((t for t in tables if self._normalize(t["name"]) == self._normalize(date_table_name)), None)
            if not existing_date_table:
                existing_date_table = {"name": date_table_name, "columns": []}
                tables.append(existing_date_table)
            for key, label in derived_specs:
                field_id = f"__derived__.{key}.{fact_date_col}"
                existing_norm = {self._normalize(c["column"]) for c in existing_date_table["columns"]}
                if self._normalize(label) in existing_norm:
                    continue
                dimensions.append(
                    {
                        "id": field_id,
                        "table": date_table_name,
                        "column": label,
                        "type": "derived",
                    }
                )
                existing_date_table["columns"].append(
                    {
                        "column": label,
                        "type": "derived",
                        "id": field_id,
                        "kind": "dimension",
                        "queryable": True,
                    }
                )

        # Prefer measures from fact table in builder defaults.
        fact_measures = [m for m in measures if m["table"] == fact_table]
        if fact_measures:
            measures = fact_measures + [m for m in measures if m["table"] != fact_table]

        return {"factTable": fact_table, "dimensions": dimensions, "measures": measures, "tables": tables}

    def _find_join_key(self, fact_table: str, dim_table: str) -> Optional[Tuple[str, str]]:
        cache_key = (fact_table, dim_table)
        if cache_key in self._join_cache:
            return self._join_cache[cache_key]
        fact_cols = [c["column"] for c in self._get_columns_with_types(fact_table)]
        dim_cols = [c["column"] for c in self._get_columns_with_types(dim_table)]
        fact_norm = {self._normalize(c): c for c in fact_cols}
        dim_norm = {self._normalize(c): c for c in dim_cols}
        for dim_key_norm, dim_key in dim_norm.items():
            if not (dim_key_norm.endswith("id") or dim_key_norm.endswith("key")):
                continue
            if dim_key_norm in fact_norm:
                self._join_cache[cache_key] = (fact_norm[dim_key_norm], dim_key)
                return self._join_cache[cache_key]

        # Common FK patterns: dim id can map to table-prefixed key in fact.
        for dim_key_norm, dim_key in dim_norm.items():
            if not (dim_key_norm.endswith("id") or dim_key_norm.endswith("key")):
                continue
            for fact_key_norm, fact_key in fact_norm.items():
                if dim_key_norm in fact_key_norm or fact_key_norm in dim_key_norm:
                    self._join_cache[cache_key] = (fact_key, dim_key)
                    return self._join_cache[cache_key]
        self._join_cache[cache_key] = None
        return None

    def build_and_run_query(
        self,
        rows: List[str],
        measure: str,
        aggregation: str = "sum",
        limit: Optional[int] = 50,
    ) -> Dict[str, Any]:
        fields = self.get_fields()
        fact_table = fields["factTable"]
        valid_dimensions = {d["id"]: d for d in fields["dimensions"]}
        valid_measures = {m["id"]: m for m in fields["measures"]}
        if measure not in valid_measures:
            raise ValueError("Selected measure is not valid.")
        warnings: List[str] = []
        for row_field in rows:
            if row_field not in valid_dimensions:
                raise ValueError(f"Invalid row field: {row_field}")

        agg = aggregation.lower()
        if agg not in {"sum", "avg", "min", "max", "count"}:
            raise ValueError("Invalid aggregation.")

        joins: List[str] = []
        select_parts: List[str] = []
        group_by_parts: List[str] = []
        aliases_in_use: Dict[str, str] = {fact_table: "fs"}
        alias_counter = 1
        fact_columns_list = [c["column"] for c in self._get_columns_with_types(fact_table)]
        fact_columns = set(fact_columns_list)
        fact_columns_norm = {self._normalize(name): name for name in fact_columns_list}
        fact_date_col = self._find_fact_date_column(self._get_columns_with_types(fact_table))

        for row_field in rows:
            meta = valid_dimensions[row_field]
            table = meta["table"]
            column = meta["column"]
            if row_field.startswith("__derived__."):
                parts = row_field.split(".")
                if len(parts) < 3:
                    raise ValueError(f"Invalid derived field format: {row_field}")
                derived_key = parts[1]
                fact_date_col = ".".join(parts[2:])
                date_expr = f"TRY_CAST(fs.{self._quote(fact_date_col)} AS date)"
                if derived_key == "year":
                    expr = f"YEAR({date_expr})"
                elif derived_key == "monthname":
                    expr = f"DATENAME(MONTH, {date_expr})"
                elif derived_key == "month":
                    expr = f"MONTH({date_expr})"
                elif derived_key == "quarter":
                    expr = f"DATEPART(QUARTER, {date_expr})"
                else:
                    raise ValueError(f"Unsupported derived date field: {derived_key}")
                alias = self._safe_alias(column)
                select_parts.append(f"{expr} AS {self._quote(alias)}")
                group_by_parts.append(expr)
                continue
            if table == fact_table:
                expr = f"fs.{self._quote(column)}"
            else:
                if table not in aliases_in_use:
                    join_key = self._find_join_key(fact_table, table)
                    if not join_key:
                        # If date dimension cannot join physically, derive from fact date directly.
                        table_norm = self._normalize(table)
                        col_norm = self._normalize(column)
                        if "dimdate" in table_norm and fact_date_col:
                            date_expr = f"TRY_CAST(fs.{self._quote(fact_date_col)} AS date)"
                            if col_norm == "year":
                                expr = f"YEAR({date_expr})"
                            elif col_norm == "monthname":
                                expr = f"DATENAME(MONTH, {date_expr})"
                            elif col_norm == "month":
                                expr = f"MONTH({date_expr})"
                            elif col_norm == "quarter":
                                expr = f"DATEPART(QUARTER, {date_expr})"
                            elif col_norm in {"date", "fulldate"}:
                                expr = date_expr
                            else:
                                expr = ""
                            if expr:
                                alias = self._safe_alias(column)
                                select_parts.append(f"{expr} AS {self._quote(alias)}")
                                group_by_parts.append(expr)
                                continue
                        # Fallback: map the requested dim column to best matching fact column.
                        fallback_col = self._resolve_fact_column_fallback(column, fact_columns_list)
                        if fallback_col:
                            expr = f"fs.{self._quote(fallback_col)}"
                            alias = self._safe_alias(column)
                            select_parts.append(f"{expr} AS {self._quote(alias)}")
                            group_by_parts.append(expr)
                            continue
                        # Last-resort synthetic bucket to avoid hard failure.
                        expr = "'N/A'"
                        alias = self._safe_alias(column)
                        select_parts.append(f"{expr} AS {self._quote(alias)}")
                        warnings.append(f"Could not resolve join for dimension '{column}', used synthetic bucket.")
                        continue
                    fact_key, dim_key = join_key
                    table_alias = f"d{alias_counter}"
                    alias_counter += 1
                    aliases_in_use[table] = table_alias
                    joins.append(
                        f"LEFT JOIN {table} {table_alias} "
                        f"ON fs.{self._quote(fact_key)} = {table_alias}.{self._quote(dim_key)}"
                    )
                table_alias = aliases_in_use[table]
                expr = f"{table_alias}.{self._quote(column)}"
            alias = self._safe_alias(column)
            select_parts.append(f"{expr} AS {self._quote(alias)}")
            group_by_parts.append(expr)

        measure_meta = valid_measures[measure]
        measure_table = measure_meta["table"]
        if measure_table == fact_table:
            measure_expr = f"fs.{self._quote(measure_meta['column'])}"
        else:
            if measure_table not in aliases_in_use:
                join_key = self._find_join_key(fact_table, measure_table)
                if not join_key:
                    fallback_col = self._resolve_fact_column_fallback(measure_meta["column"], fact_columns_list)
                    if fallback_col:
                        measure_expr = f"fs.{self._quote(fallback_col)}"
                    else:
                        raise ValueError(f"Cannot resolve selected measure: {measure_meta['column']}")
                else:
                    fact_key, dim_key = join_key
                    table_alias = f"d{alias_counter}"
                    alias_counter += 1
                    aliases_in_use[measure_table] = table_alias
                    joins.append(
                        f"LEFT JOIN {measure_table} {table_alias} "
                        f"ON fs.{self._quote(fact_key)} = {table_alias}.{self._quote(dim_key)}"
                    )
                    measure_alias_table = aliases_in_use[measure_table]
                    measure_expr = f"{measure_alias_table}.{self._quote(measure_meta['column'])}"
            else:
                measure_alias_table = aliases_in_use[measure_table]
                measure_expr = f"{measure_alias_table}.{self._quote(measure_meta['column'])}"
        measure_alias = self._safe_alias(f"{agg}_{measure_meta['column']}")
        if agg == "count":
            metric_sql = f"COUNT({measure_expr}) AS {self._quote(measure_alias)}"
        else:
            metric_sql = f"{agg.upper()}({measure_expr}) AS {self._quote(measure_alias)}"
        select_parts.append(metric_sql)

        sql_lines = ["SELECT"]
        if limit is None:
            sql_lines.append("  " + ",\n  ".join(select_parts))
        else:
            top_n = max(1, min(int(limit), 500))
            sql_lines.append(f"  TOP {top_n} " + ",\n  ".join(select_parts))
        sql_lines.append(f"FROM {fact_table} fs")
        sql_lines.extend(joins)
        if group_by_parts:
            sql_lines.append("GROUP BY " + ", ".join(group_by_parts))
            sql_lines.append(f"ORDER BY {self._quote(measure_alias)} DESC")
        sql = "\n".join(sql_lines)
        if not self.sql_service.sql_is_safe(sql):
            raise ValueError("SQL safety policy blocked this query.")
        data = self.sql_service.run_query(sql)
        return {"sql": sql, "data": data, "warnings": warnings}
