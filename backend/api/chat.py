import re

from fastapi import APIRouter

from schemas.chat import ChatRequest, ChatResponse
from services.chart_service import ChartService
from services.llm_service import LLMService
from services.sql_service import SQLService

router = APIRouter()
sql_service = SQLService()
chart_service = ChartService()
llm_service = LLMService()


@router.post("/api/chat", response_model=ChatResponse)
def chat(payload: ChatRequest) -> ChatResponse:
    question = payload.question.strip()
    question_lower = question.lower()
    intent = llm_service.classify_intent(question)

    if intent == "small_talk":
        return ChatResponse(
            text=llm_service.build_small_talk_response(question),
            data=[],
            chartType="table",
            sql="-- no sql for small talk",
        )

    plan = sql_service.build_sql_with_plan(question)
    sql = plan["sql"]
    time_related = bool(plan["time_related"])
    confidence = str(plan.get("confidence") or "medium")
    warnings = list(plan.get("warnings") or [])
    assumptions = list(plan.get("assumptions") or [])
    ambiguity = confidence == "low"
    suggested_dimensions = plan.get("suggestedDimensions") or []
    clarification_prompt = None
    if ambiguity and suggested_dimensions:
        clarification_prompt = (
            "I ran the best guess query with low confidence. "
            f"Please confirm one grouping dimension: {', '.join(suggested_dimensions[:4])}."
        )
    if re.search(r"\btop\s*-?\s*\d+", question_lower) and "group by" not in sql.lower():
        return ChatResponse(
            text=(
                "Ranking query detected, but grouping dimensions were not resolved from schema metadata. "
                "Please specify the dimension explicitly (for example: by region, by product, by route)."
            ),
            data=[],
            chartType="table",
            sql=sql,
            confidence=confidence,
            warnings=warnings + ["Ranking query needs explicit grouping field."],
            assumptions=assumptions,
            ambiguity=True,
            clarificationPrompt=clarification_prompt,
        )
    if not sql_service.sql_is_safe(sql):
        return ChatResponse(
            text="SQL safety policy blocked this query. Please ask using read-only analytics language.",
            data=[],
            chartType="table",
            sql=sql,
            confidence=confidence,
            warnings=warnings + ["SQL safety policy blocked this generated query."],
            assumptions=assumptions,
            ambiguity=True,
            clarificationPrompt=clarification_prompt,
        )

    try:
        data = sql_service.run_query(sql)
        chart_type = chart_service.infer_chart_type(question, data, time_related)
        insight = llm_service.build_insight(question, data, chart_type, sql)
        if ambiguity:
            warnings = warnings + ["Low confidence interpretation. Review SQL or refine your prompt."]
        return ChatResponse(
            text=insight,
            data=data,
            chartType=chart_type,
            sql=sql,
            confidence=confidence,
            warnings=warnings,
            assumptions=assumptions,
            ambiguity=ambiguity,
            clarificationPrompt=clarification_prompt,
        )
    except Exception as exc:
        return ChatResponse(
            text=f"A data access issue occurred while executing this query: {exc}",
            data=[],
            chartType="table",
            sql=sql,
            confidence=confidence,
            warnings=warnings + ["Query execution failed at data access layer."],
            assumptions=assumptions,
            ambiguity=True,
            clarificationPrompt=clarification_prompt,
        )
