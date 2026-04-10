from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    question: str


class ChatResponse(BaseModel):
    text: str
    data: List[Dict[str, Any]]
    chartType: str
    sql: str
    confidence: Optional[str] = None
    warnings: List[str] = Field(default_factory=list)
    assumptions: List[str] = Field(default_factory=list)
    ambiguity: Optional[bool] = None
    clarificationPrompt: Optional[str] = None
