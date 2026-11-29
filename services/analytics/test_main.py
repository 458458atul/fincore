from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

# --- Test 1: Fee Calculation (Decimal Precision) ---
def test_calculate_fee_success():
    response = client.post("/calculate-fee", json={"amount": 100.50, "fee_rate": 0.025})
    assert response.status_code == 200
    data = response.json()
    assert data["fee_amount"] == "2.5125"
    assert data["rounded_fee"] == "2.51"

def test_calculate_fee_invalid_amount():
    # Negative amount should fail validation
    response = client.post("/calculate-fee", json={"amount": -10, "fee_rate": 0.025})
    assert response.status_code == 422 # FastAPI validation error

# --- Test 2: Risk Analytics (High Risk) ---
def test_risk_high_severity():
    response = client.post("/risk/analyze", json={
        "amount": 15000,
        "transaction_count_1h": 15,
        "is_new_beneficiary": True,
        "user_avg_amount": 1000
    })
    assert response.status_code == 200
    data = response.json()
    assert data["risk_score"] == 100
    assert data["severity"] == "high"
    assert "HIGH_VELOCITY" in data["flags"]
    assert "AMOUNT_ANOMALY" in data["flags"]

# --- Test 3: Risk Analytics (Low Risk) ---
def test_risk_low_severity():
    response = client.post("/risk/analyze", json={
        "amount": 500,
        "transaction_count_1h": 2,
        "is_new_beneficiary": False,
        "user_avg_amount": 1000
    })
    assert response.status_code == 200
    data = response.json()
    assert data["risk_score"] == 0
    assert data["severity"] == "low"
    assert len(data["flags"]) == 0