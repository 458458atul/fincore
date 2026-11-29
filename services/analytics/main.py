from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from decimal import Decimal, ROUND_HALF_EVEN
import uvicorn

app = FastAPI(title="FinCore Analytics Service")

# --- Schemas ---
class FeeRequest(BaseModel):
    amount: Decimal = Field(..., gt=0, description="Transaction amount")
    fee_rate: Decimal = Field(..., gt=0, description="Fee rate (e.g., 0.025 for 2.5%)")

class FeeResponse(BaseModel):
    amount: Decimal
    fee_rate: Decimal
    fee_amount: Decimal
    total_deducted: Decimal
    rounded_fee: Decimal

# --- Helper Function for Decimal Rounding ---
def calculate_fee(amount: Decimal, rate: Decimal) -> Decimal:
    # Fee = amount * rate
    # Banker's Rounding (ROUND_HALF_EVEN) is standard in finance
    fee = amount * rate
    return fee.quantize(Decimal('0.0001'), rounding=ROUND_HALF_EVEN)

# --- Endpoints ---

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "analytics"}

@app.post("/calculate-fee", response_model=FeeResponse)
def fee_endpoint(request: FeeRequest):
    try:
        fee = calculate_fee(request.amount, request.fee_rate)
        return FeeResponse(
            amount=request.amount,
            fee_rate=request.fee_rate,
            fee_amount=fee,
            total_deducted=request.amount + fee,
            rounded_fee=fee.quantize(Decimal('0.01'), rounding=ROUND_HALF_EVEN)
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)