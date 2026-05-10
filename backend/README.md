# MoneyPilot AI Backend

Optional local backend for free, offline-friendly model training.

This backend is not required for the mobile app. The React app works without it. Use this only when you want to train local models on exported expense data.

## Zero-dependency server

Works with the Python already on this machine:

```bash
python server.py
```

This starts by default on `http://127.0.0.1:8787`:

- `GET http://127.0.0.1:8787/health`
- `POST http://127.0.0.1:8787/forecast/expenses`

## Optional FastAPI setup

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

## Train

Export JSON from the app settings, then run:

```bash
python train_model.py --input ..\moneypilot-backup.json --output model.json
```

## Run FastAPI API

```bash
uvicorn main:app --reload --port 8787
```

Endpoints:

- `GET /health`
- `POST /forecast/expenses`

The current model is intentionally simple and free: monthly seasonal average with trend. It can later be replaced with ARIMA, Prophet, or XGBoost without changing the frontend contract.

## Egyptian synthetic training data

The project can now generate a free starter dataset for budget intelligence. It uses synthetic Egyptian household profiles shaped around CAPMAS/HIECS-style income, expenditure, and consumption categories. This is not official microdata; it is a clean bootstrap layer until licensed/open microdata is added.

Generate data:

```bash
cd backend
python generate_egyptian_dataset.py --households 2000 --months 12 --output-dir training_data
```

Outputs:

- `training_data/egyptian_expenses.jsonl`
- `training_data/egyptian_budgets.jsonl`
- `training_data/egyptian_monthly_summary.csv`
- `training_data/metadata.json`

Train baseline budget profiles:

```bash
python train_budget_profiles.py --input training_data/egyptian_monthly_summary.csv --output training_data/budget_profiles_model.json
```

Useful Egyptian sources to calibrate this later:

- CAPMAS HIECS catalog: `https://www.censusinfo.capmas.gov.eg/Metadata-en-v4.2/index.php/catalog/HIECS`
- CAPMAS HIECS 2021 metadata: `https://www.censusinfo.capmas.gov.eg/Metadata-en-v4.2/index.php/catalog/747`
- CAPMAS CPI/inflation releases for category pressure calibration.
