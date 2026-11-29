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

class RiskCheckRequest(BaseModel):
    amount: Decimal = Field(..., gt=0)
    transaction_count_1h: int = Field(..., ge=0, description="Number of transactions in the last hour")
    is_new_beneficiary: bool
    user_avg_amount: Decimal = Field(..., gt=0)

class RiskCheckResponse(BaseModel):
    risk_score: int
    severity: str
    flags: list[str]
    disclaimer: str

# --- Helper Function ---
def calculate_fee(amount: Decimal, rate: Decimal) -> Decimal:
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

@app.post("/risk/analyze", response_model=RiskCheckResponse)
def analyze_risk(request: RiskCheckRequest):
    score = 0
    flags = []

    if request.transaction_count_1h > 10:
        score += 30
        flags.append("HIGH_VELOCITY")

    if request.amount > (request.user_avg_amount * 5):
        score += 40
        flags.append("AMOUNT_ANOMALY")

    if request.is_new_beneficiary and request.amount > 10000:
        score += 30
        flags.append("NEW_BENEFICIARY_LARGE")

    severity = "low"
    if score >= 70:
        severity = "high"
    elif score >= 40:
        severity = "medium"

    return RiskCheckResponse(
        risk_score=min(score, 100),
        severity=severity,
        flags=flags,
        disclaimer="Decision support only, not proof of fraud."
    )

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)