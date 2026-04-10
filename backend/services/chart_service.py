import re
from typing import Any, Dict, List


class ChartService:
    @staticmethod
    def infer_chart_type(question: str, data: List[Dict[str, Any]], time_related: bool) -> str:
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

        if re.search(r"\btop\s*-?\s*\d+", q):
            # Top-N queries are usually ranking comparisons.
            return "bar"
        if any(token in q for token in ["kpi", "how much", "total revenue"]):
            return "kpi"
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

        if not data:
            return "table"
        first = data[0]
        numeric_cols = [k for k, v in first.items() if isinstance(v, (int, float))]
        if len(numeric_cols) >= 2:
            return "scatter"
        if len(numeric_cols) == 1 and len(first.keys()) >= 2:
            return "bar"
        return "table"
