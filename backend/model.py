from __future__ import annotations

from collections import defaultdict
from datetime import datetime
from statistics import mean
from typing import Any


def month_key(value: str) -> str:
    return datetime.fromisoformat(value.replace("Z", "+00:00")).strftime("%Y-%m")


def train_monthly_model(expenses: list[dict[str, Any]]) -> dict[str, Any]:
    totals: dict[str, float] = defaultdict(float)
    recurring_total = 0.0

    for expense in expenses:
        amount = float(expense.get("amount", 0) or 0)
        totals[month_key(expense["date"])] += amount
        if expense.get("recurring"):
            recurring_total += amount

    ordered = sorted(totals.items())
    values = [total for _, total in ordered]
    baseline = mean(values[-6:]) if values else 0.0
    trend = 0.0

    if len(values) >= 2:
        trend = (values[-1] - values[0]) / max(1, len(values) - 1)

    return {
        "model": "local-seasonal-average",
        "trainedAt": datetime.utcnow().isoformat() + "Z",
        "months": ordered,
        "baseline": max(baseline, recurring_total),
        "trend": trend,
        "sampleSize": len(expenses),
    }


def forecast_from_model(model: dict[str, Any], periods: int = 3) -> list[dict[str, float | str]]:
    baseline = float(model.get("baseline", 0) or 0)
    trend = float(model.get("trend", 0) or 0)
    sample_size = int(model.get("sampleSize", 0) or 0)
    base_confidence = 0.82 if sample_size >= 12 else 0.62

    return [
        {
            "label": f"+{index + 1} month",
            "value": max(0, round(baseline + trend * (index + 1), 2)),
            "confidence": max(0.4, round(base_confidence - index * 0.1, 2)),
        }
        for index in range(periods)
    ]
