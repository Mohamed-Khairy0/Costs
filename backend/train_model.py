from __future__ import annotations

import argparse
import json
from pathlib import Path

from model import train_monthly_model


def main() -> None:
    parser = argparse.ArgumentParser(description="Train a free local MoneyPilot expense forecast model.")
    parser.add_argument("--input", required=True, help="Path to app backup JSON exported from Settings.")
    parser.add_argument("--output", default="model.json", help="Path to write trained model JSON.")
    args = parser.parse_args()

    payload = json.loads(Path(args.input).read_text(encoding="utf-8"))
    expenses = payload.get("expenses", payload if isinstance(payload, list) else [])
    model = train_monthly_model(expenses)

    Path(args.output).write_text(json.dumps(model, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Trained {model['model']} with {model['sampleSize']} expenses -> {args.output}")


if __name__ == "__main__":
    main()
