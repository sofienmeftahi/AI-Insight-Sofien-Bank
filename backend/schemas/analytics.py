from typing import List, Optional

from pydantic import BaseModel


class AnalyticsQueryRequest(BaseModel):
    rows: Optional[List[str]] = None
    measure: str
    aggregation: str = "sum"
    limit: Optional[int] = 50
