import re
from typing import Any, Dict, List


class ChartService:
    @staticmethod
    def _is_year_comparison_columns(columns: List[str]) -> bool:
        year_suffix_cols = [col for col in columns if re.search(r"_(19\d{2}|20\d{2})$", col.lower())]
        has_delta = any(col.lower() == "delta" for col in columns)
        return len(year_suffix_cols) >= 2 or (year_suffix_cols and has_delta)

    @staticmethod
    def _has_time_axis(columns: List[str]) -> bool:
        tokens = ("year", "month", "quarter", "date", "week", "day")
        return any(any(tok in col.lower() for tok in tokens) for col in columns)

    @staticmethod
    def _is_kpi_intent(q: str) -> bool:
        return any(token in q for token in ["kpi", "single value", "overall total", "headline metric"])

    @staticmethod
    def infer_chart_type(question: str, data: List[Dict[str, Any]], time_related: bool, sql: str = "") -> str:
        q = question.lower()
        # Explicit user override first.
        if any(token in q for token in ["as table", "table", "tabular"]):
            return "table"
        if any(token in q for token in ["as pie", "pie chart"]):
            return "pie"
        if any(token in q for token in ["as line", "line chart"]):
            return "line"
        if any(token in q for token in ["as bar", "bar chart"]):
            return "bar"
        if any(token in q for token in ["as area", "area chart"]):
            return "area"
        if any(token in q for token in ["as scatter", "scatter chart"]):
            return "scatter"
        if any(token in q for token in ["as radar", "radar chart"]):
            return "radar"

        if not data:
            return "table"
        first = data[0]
        columns = list(first.keys())
        numeric_cols = [k for k, v in first.items() if isinstance(v, (int, float))]
        row_count = len(data)
        sql_lower = sql.lower()

        # Shape-first rules (more reliable than wording for managers).
        if ChartService._is_year_comparison_columns(columns):
            return "bar"
        if "group by" in sql_lower and ("year(" in sql_lower or " as year" in sql_lower):
            return "line"
        if ChartService._has_time_axis(columns) and len(numeric_cols) >= 1 and row_count > 1:
            return "line"
        if len(numeric_cols) >= 2 and row_count > 2:
            return "bar"
        if len(numeric_cols) == 1 and len(columns) >= 2 and row_count > 1:
            return "bar"
        if row_count == 1 and len(numeric_cols) == 1 and ChartService._is_kpi_intent(q):
            return "kpi"

        # Wording fallback rules.
        if re.search(r"\btop\s*-?\s*\d+", q):
            return "bar"
        if time_related:
            return "line"
        if any(token in q for token in ["breakdown", "share", "composition"]):
            return "pie"
        if any(token in q for token in ["correlation", "scatter"]):
            return "scatter"
        if any(token in q for token in ["profile", "radar"]):
            return "radar"
        if any(token in q for token in ["volume", "stack", "area"]):
            return "area"

        if len(numeric_cols) >= 2:
            return "scatter"
        if len(numeric_cols) == 1 and len(first.keys()) >= 2:
            return "bar"
        return "table"
