from __future__ import annotations

import argparse
import csv
import json
import random
from datetime import UTC, date, datetime
from pathlib import Path
from uuid import uuid4

from egyptian_finance_profiles import CATEGORIES, EGYPTIAN_PROFILES, INFLATION_SCENARIOS, normalized_weights


PAYMENT_METHODS = ["Cash", "Card", "Wallet", "Bank Transfer"]


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate synthetic Egyptian personal-finance training data.")
    parser.add_argument("--households", type=int, default=2000, help="Number of anonymous households to simulate.")
    parser.add_argument("--months", type=int, default=12, help="Number of months per household.")
    parser.add_argument("--seed", type=int, default=42, help="Random seed for reproducible datasets.")
    parser.add_argument("--output-dir", default="training_data", help="Directory to write JSONL/CSV outputs.")
    args = parser.parse_args()

    random.seed(args.seed)
    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    expenses_path = output_dir / "egyptian_expenses.jsonl"
    budgets_path = output_dir / "egyptian_budgets.jsonl"
    monthly_path = output_dir / "egyptian_monthly_summary.csv"

    with (
        expenses_path.open("w", encoding="utf-8") as expenses_file,
        budgets_path.open("w", encoding="utf-8") as budgets_file,
        monthly_path.open("w", newline="", encoding="utf-8") as monthly_file,
    ):
        writer = csv.DictWriter(
            monthly_file,
            fieldnames=[
                "household_id",
                "month",
                "profile",
                "income",
                "household_size",
                "inflation_scenario",
                "savings_goal",
                "total_spent",
                "remaining_after_goal",
                *[f"spent_{category}" for category in CATEGORIES],
                *[f"limit_{category}" for category in CATEGORIES],
            ],
        )
        writer.writeheader()

        for household_index in range(args.households):
            profile = random.choice(EGYPTIAN_PROFILES)
            household_id = f"hh_{household_index:06d}"
            income = random.randint(*profile.monthly_income_range)
            household_size = random.randint(*profile.household_size_range)
            savings_rate = random.uniform(*profile.savings_rate_range)
            month_weights = normalized_weights(profile.weights)

            for month_offset in range(args.months):
                month = month_key(month_offset)
                scenario = random.choice(list(INFLATION_SCENARIOS))
                savings_goal = round(income * jitter(savings_rate, 0.12))
                spending_room = max(0, income - savings_goal)
                limits = category_limits(spending_room, month_weights, scenario)
                spent = simulate_spending(limits, scenario)
                total_spent = round(sum(spent.values()), 2)

                budget_record = {
                    "household_id": household_id,
                    "month": month,
                    "profile": profile.key,
                    "income": income,
                    "household_size": household_size,
                    "inflation_scenario": scenario,
                    "savings_goal": savings_goal,
                    "category_limits": limits,
                    "generated_at": datetime.now(UTC).isoformat(),
                }
                budgets_file.write(json.dumps(budget_record, ensure_ascii=False) + "\n")

                for category, amount in spent.items():
                    for expense in split_category_into_expenses(household_id, month, category, amount, scenario):
                        expenses_file.write(json.dumps(expense, ensure_ascii=False) + "\n")

                writer.writerow({
                    "household_id": household_id,
                    "month": month,
                    "profile": profile.key,
                    "income": income,
                    "household_size": household_size,
                    "inflation_scenario": scenario,
                    "savings_goal": savings_goal,
                    "total_spent": total_spent,
                    "remaining_after_goal": round(income - savings_goal - total_spent, 2),
                    **{f"spent_{category}": round(spent.get(category, 0), 2) for category in CATEGORIES},
                    **{f"limit_{category}": round(limits.get(category, 0), 2) for category in CATEGORIES},
                })

    metadata = {
        "created_at": datetime.now(UTC).isoformat(),
        "households": args.households,
        "months": args.months,
        "seed": args.seed,
        "source_note": "Synthetic Egyptian profiles inspired by public HIECS/CAPMAS categories; not official microdata.",
        "files": [expenses_path.name, budgets_path.name, monthly_path.name],
    }
    (output_dir / "metadata.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Generated {args.households * args.months} household-months -> {output_dir}")


def month_key(offset: int) -> str:
    today = date.today()
    year = today.year - ((11 - offset) // 12)
    month = ((today.month - 1 - (11 - offset)) % 12) + 1
    return f"{year:04d}-{month:02d}"


def category_limits(spending_room: float, weights: dict[str, float], scenario: str) -> dict[str, float]:
    pressure = INFLATION_SCENARIOS[scenario]
    limits: dict[str, float] = {}
    for category in CATEGORIES:
        category_pressure = pressure_for_category(category, scenario, pressure)
        limits[category] = round(spending_room * weights[category] * category_pressure, 2)
    total = sum(limits.values()) or 1.0
    if total > spending_room:
        scale = spending_room / total
        limits = {category: round(amount * scale, 2) for category, amount in limits.items()}
    return limits


def simulate_spending(limits: dict[str, float], scenario: str) -> dict[str, float]:
    spent: dict[str, float] = {}
    for category, limit in limits.items():
        pressure = pressure_for_category(category, scenario, INFLATION_SCENARIOS[scenario])
        utilization = random.uniform(0.65, 1.08) * pressure
        if random.random() < 0.08:
            utilization *= random.uniform(1.10, 1.45)
        spent[category] = round(max(0, limit * utilization), 2)
    return spent


def split_category_into_expenses(household_id: str, month: str, category: str, amount: float, scenario: str) -> list[dict[str, object]]:
    if amount <= 0:
        return []
    count = random.randint(1, 4) if category in {"Rent", "Bills", "Subscriptions"} else random.randint(4, 14)
    parts = random_parts(amount, count)
    expenses = []
    recurring = category in {"Rent", "Bills", "Subscriptions"}
    for part in parts:
        day = random.randint(1, 28)
        expense_date = f"{month}-{day:02d}T12:00:00"
        expenses.append({
            "id": str(uuid4()),
            "household_id": household_id,
            "amount": round(part, 2),
            "category": category,
            "paymentMethod": random.choice(PAYMENT_METHODS),
            "date": expense_date,
            "note": note_for(category, scenario),
            "recurring": recurring,
            "createdAt": expense_date,
            "updatedAt": expense_date,
        })
    return expenses


def random_parts(total: float, count: int) -> list[float]:
    cuts = sorted(random.random() for _ in range(count - 1))
    points = [0.0, *cuts, 1.0]
    return [total * (points[index + 1] - points[index]) for index in range(count)]


def pressure_for_category(category: str, scenario: str, pressure: float) -> float:
    if scenario == "food_pressure" and category == "Food":
        return pressure
    if scenario == "transport_pressure" and category == "Transport":
        return pressure
    if scenario == "broad_pressure" and category in {"Food", "Transport", "Bills"}:
        return pressure
    return 1.0


def note_for(category: str, scenario: str) -> str:
    if scenario == "food_pressure" and category == "Food":
        return "food price pressure"
    if scenario == "transport_pressure" and category == "Transport":
        return "transport pressure"
    return category.lower()


def jitter(value: float, spread: float) -> float:
    return max(0, value * random.uniform(1 - spread, 1 + spread))


if __name__ == "__main__":
    main()
