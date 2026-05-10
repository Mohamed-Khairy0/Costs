from __future__ import annotations

import argparse
import csv
import json
from collections import defaultdict
from datetime import UTC, datetime
from pathlib import Path
from statistics import mean

from egyptian_finance_profiles import CATEGORIES


def main() -> None:
    parser = argparse.ArgumentParser(description="Train baseline Egyptian budget profiles from synthetic or exported monthly data.")
    parser.add_argument("--input", default="training_data/egyptian_monthly_summary.csv", help="Monthly summary CSV.")
    parser.add_argument("--output", default="training_data/budget_profiles_model.json", help="Output model JSON.")
    args = parser.parse_args()

    rows = read_rows(Path(args.input))
    model = train_profiles(rows)
    Path(args.output).write_text(json.dumps(model, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Trained budget profiles from {len(rows)} monthly rows -> {args.output}")


def read_rows(path: Path) -> list[dict[str, str]]:
    with path.open(newline="", encoding="utf-8") as file:
        return list(csv.DictReader(file))


def train_profiles(rows: list[dict[str, str]]) -> dict[str, object]:
    grouped: dict[str, list[dict[str, str]]] = defaultdict(list)
    for row in rows:
        grouped[row["profile"]].append(row)

    profiles = {}
    for profile, items in grouped.items():
        savings_rates = [safe_float(row["savings_goal"]) / max(1, safe_float(row["income"])) for row in items]
        spent_shares = defaultdict(list)
        limit_shares = defaultdict(list)
        success_rows = []

        for row in items:
            income = max(1, safe_float(row["income"]))
            total_spent = max(1, safe_float(row["total_spent"]))
            remaining = safe_float(row["remaining_after_goal"])
            success_rows.append(remaining >= 0)
            for category in CATEGORIES:
                spent_shares[category].append(safe_float(row[f"spent_{category}"]) / total_spent)
                limit_shares[category].append(safe_float(row[f"limit_{category}"]) / income)

        profiles[profile] = {
            "sampleSize": len(items),
            "recommendedSavingsRate": round(mean(savings_rates), 4),
            "planSuccessRate": round(sum(success_rows) / max(1, len(success_rows)), 4),
            "spentShareByCategory": {category: round(mean(values), 4) for category, values in spent_shares.items()},
            "limitShareOfIncome": {category: round(mean(values), 4) for category, values in limit_shares.items()},
        }

    return {
        "model": "egyptian-budget-profile-baseline",
        "trainedAt": datetime.now(UTC).isoformat(),
        "categories": CATEGORIES,
        "profiles": profiles,
    }


def safe_float(value: str | None) -> float:
    try:
        return float(value or 0)
    except ValueError:
        return 0.0


if __name__ == "__main__":
    main()
