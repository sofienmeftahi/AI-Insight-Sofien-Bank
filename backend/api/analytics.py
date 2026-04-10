from typing import Any, Dict

from fastapi import APIRouter, HTTPException

from schemas.analytics import AnalyticsQueryRequest
from services.analytics_builder_service import AnalyticsBuilderService
from services.chart_service import ChartService

router = APIRouter()
chart_service = ChartService()
analytics_builder_service = AnalyticsBuilderService()


@router.get("/api/analytics/fields")
def analytics_fields() -> Dict[str, Any]:
    try:
        return analytics_builder_service.get_fields()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to load analytics fields: {exc}") from exc


@router.post("/api/analytics/query")
def analytics_query(payload: AnalyticsQueryRequest) -> Dict[str, Any]:
    try:
        result = analytics_builder_service.build_and_run_query(
            rows=payload.rows or [],
            measure=payload.measure,
            aggregation=payload.aggregation,
            limit=payload.limit,
        )
        chart_type = chart_service.infer_chart_type("analytics builder", result["data"], False)
        return {
            "data": result["data"],
            "sql": result["sql"],
            "chartType": chart_type,
            "warnings": result.get("warnings", []),
        }
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Analytics query failed: {exc}") from exc
