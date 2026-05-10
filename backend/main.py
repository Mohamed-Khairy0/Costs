from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from model import forecast_from_model, train_monthly_model


app = FastAPI(title="MoneyPilot AI Local Backend", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "capacitor://localhost",
        "ionic://localhost",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ExpensePayload(BaseModel):
    id: str | None = None
    amount: float = Field(ge=0)
    category: str
    paymentMethod: str | None = None
    date: str
    note: str | None = None
    recurring: bool = False


class ForecastRequest(BaseModel):
    expenses: list[ExpensePayload]
    periods: int = Field(default=3, ge=1, le=12)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "mode": "local-free"}


@app.post("/forecast/expenses")
def forecast_expenses(payload: ForecastRequest) -> dict[str, object]:
    expenses = [expense.model_dump() for expense in payload.expenses]
    model = train_monthly_model(expenses)
    return {
        "model": model["model"],
        "generatedAt": model["trainedAt"],
        "points": forecast_from_model(model, payload.periods),
    }
