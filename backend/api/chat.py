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
    try:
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
                    "I detected a ranking request, but the grouping field is still ambiguous. "
                    "Please pick one dimension to continue: agency, zone, product, customer, or segment."
                ),
                data=[],
                chartType="table",
                sql=sql,
                confidence=confidence,
                warnings=warnings + ["Ranking query needs explicit grouping field."],
                assumptions=assumptions,
                ambiguity=True,
                clarificationPrompt=clarification_prompt
                or "Try: 'Top 10 by volume by agency' or 'Top 5 products by approval rate'.",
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

        schema_ok, schema_issues = sql_service.validate_sql_against_schema(sql)
        if not schema_ok:
            return ChatResponse(
                text=(
                    "I generated a query draft, but schema validation failed. "
                    "Please refine the requested metric/dimension and try again."
                ),
                data=[],
                chartType="table",
                sql=sql,
                confidence="low",
                warnings=warnings + schema_issues,
                assumptions=assumptions,
                ambiguity=True,
                clarificationPrompt=(
                    "Try naming one explicit dimension and one metric, for example: "
                    "'total volume by agency in 2024'."
                ),
            )
        data = sql_service.run_query(sql)
        chart_type = chart_service.infer_chart_type(question, data, time_related, sql)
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
        # Extract original message if it's a RuntimeError we raised
        error_msg = str(exc)
        if "Rate limit" in error_msg or "high demand" in error_msg:
            return ChatResponse(
                text="Amen Bank AI is currently experiencing high demand. Please try again in a few seconds.",
                data=[],
                chartType="table",
                sql="-- error during generation",
                confidence="low",
                warnings=["AI Rate limit reached."],
                ambiguity=True
            )
        
        return ChatResponse(
            text=f"An error occurred while processing your request: {error_msg}",
            data=[],
            chartType="table",
            sql="-- execution failed",
            confidence="low",
            warnings=[f"Error: {error_msg}"],
            ambiguity=True,
        )
