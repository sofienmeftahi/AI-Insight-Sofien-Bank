from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.ml_service import CreditPredictor

router = APIRouter(prefix="/api/ml", tags=["Machine Learning"])
predictor = CreditPredictor()

class CreditRequest(BaseModel):
    customer_id: str
    amount: float
    duration: int

@router.post("/predict-loan")
async def predict_loan(request: CreditRequest):
    """
    Endpoint to predict credit decision for a customer.
    """
    result = predictor.predict_decision(
        request.customer_id, 
        request.amount, 
        request.duration
    )
    
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
        
    return result
