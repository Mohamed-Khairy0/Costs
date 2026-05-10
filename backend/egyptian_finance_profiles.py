from __future__ import annotations

from dataclasses import dataclass


CATEGORIES = [
    "Food",
    "Transport",
    "Bills",
    "Rent",
    "Health",
    "Education",
    "Entertainment",
    "Shopping",
    "Investments",
    "Subscriptions",
    "Other",
]


@dataclass(frozen=True)
class EgyptianProfile:
    key: str
    label: str
    monthly_income_range: tuple[int, int]
    household_size_range: tuple[int, int]
    savings_rate_range: tuple[float, float]
    weights: dict[str, float]


# These seed profiles are not official CAPMAS microdata. They are practical
# priors for synthetic training, shaped around Egyptian household budget
# categories and meant to be replaced or calibrated with licensed HIECS data.
EGYPTIAN_PROFILES: list[EgyptianProfile] = [
    EgyptianProfile(
        key="single_low_income",
        label="Single low income",
        monthly_income_range=(6000, 12000),
        household_size_range=(1, 1),
        savings_rate_range=(0.03, 0.10),
        weights={
            "Food": 0.25,
            "Transport": 0.14,
            "Bills": 0.10,
            "Rent": 0.24,
            "Health": 0.05,
            "Education": 0.01,
            "Entertainment": 0.04,
            "Shopping": 0.06,
            "Investments": 0.01,
            "Subscriptions": 0.02,
            "Other": 0.08,
        },
    ),
    EgyptianProfile(
        key="single_middle_income",
        label="Single middle income",
        monthly_income_range=(12000, 30000),
        household_size_range=(1, 1),
        savings_rate_range=(0.10, 0.25),
        weights={
            "Food": 0.20,
            "Transport": 0.11,
            "Bills": 0.08,
            "Rent": 0.24,
            "Health": 0.04,
            "Education": 0.03,
            "Entertainment": 0.08,
            "Shopping": 0.08,
            "Investments": 0.05,
            "Subscriptions": 0.03,
            "Other": 0.06,
        },
    ),
    EgyptianProfile(
        key="family_renting",
        label="Family renting",
        monthly_income_range=(16000, 45000),
        household_size_range=(3, 5),
        savings_rate_range=(0.05, 0.18),
        weights={
            "Food": 0.27,
            "Transport": 0.10,
            "Bills": 0.11,
            "Rent": 0.25,
            "Health": 0.07,
            "Education": 0.08,
            "Entertainment": 0.03,
            "Shopping": 0.04,
            "Investments": 0.02,
            "Subscriptions": 0.01,
            "Other": 0.02,
        },
    ),
    EgyptianProfile(
        key="family_owned_home",
        label="Family owned home",
        monthly_income_range=(18000, 60000),
        household_size_range=(3, 6),
        savings_rate_range=(0.10, 0.28),
        weights={
            "Food": 0.28,
            "Transport": 0.12,
            "Bills": 0.13,
            "Rent": 0.02,
            "Health": 0.08,
            "Education": 0.10,
            "Entertainment": 0.05,
            "Shopping": 0.07,
            "Investments": 0.08,
            "Subscriptions": 0.02,
            "Other": 0.05,
        },
    ),
    EgyptianProfile(
        key="student",
        label="Student",
        monthly_income_range=(3000, 9000),
        household_size_range=(1, 1),
        savings_rate_range=(0.00, 0.08),
        weights={
            "Food": 0.26,
            "Transport": 0.18,
            "Bills": 0.05,
            "Rent": 0.12,
            "Health": 0.03,
            "Education": 0.12,
            "Entertainment": 0.10,
            "Shopping": 0.06,
            "Investments": 0.00,
            "Subscriptions": 0.03,
            "Other": 0.05,
        },
    ),
    EgyptianProfile(
        key="high_saver",
        label="High saver",
        monthly_income_range=(30000, 90000),
        household_size_range=(1, 4),
        savings_rate_range=(0.25, 0.45),
        weights={
            "Food": 0.18,
            "Transport": 0.08,
            "Bills": 0.07,
            "Rent": 0.18,
            "Health": 0.05,
            "Education": 0.05,
            "Entertainment": 0.05,
            "Shopping": 0.06,
            "Investments": 0.18,
            "Subscriptions": 0.02,
            "Other": 0.08,
        },
    ),
]


INFLATION_SCENARIOS = {
    "normal": 1.00,
    "food_pressure": 1.12,
    "transport_pressure": 1.08,
    "broad_pressure": 1.15,
}


def normalized_weights(weights: dict[str, float]) -> dict[str, float]:
    total = sum(weights.values()) or 1.0
    return {category: weights.get(category, 0.0) / total for category in CATEGORIES}
