# AEI — AI Emergency Intelligence

AEI is a responsive evacuation training prototype with a React Native mobile
app and a browser demonstration. Users can choose a simulated disaster, use
GPS or select a map location, compare reachable shelters, preview a
risk-weighted route, navigate, simulate a road closure and confirm arrival.

> **Training prototype only.** Hazards, roads, shelters, facility details,
> alert status, travel times and evacuation counts are simulated. GPS may use
> the device's real position, but surrounding infrastructure is not verified.
> There is no official alert feed, emergency dispatch, push notification
> service, production AI service or certified route guidance.

## Run the application

### Responsive browser demonstration

Requires Python 3.11+ and has no third-party server dependencies. From the
project root:

```powershell
python demo/server.py
```

Open http://localhost:8080. The browser app includes an interactive map,
disaster and travel-mode selection, shelter/route review, simulated
turn-by-turn guidance, step advancement, rerouting and arrival confirmation.

### Mobile app

Requires Node.js 24 LTS and the Expo Go version matching the SDK declared in
`mobile/package.json`. From `mobile`:

```powershell
npm ci
node scripts/start-phone.cjs
```

Keep the phone and computer on the same Wi-Fi and scan the printed QR code.
The mobile app starts at its Home dashboard and supports GPS/demo/manual
starts, five training scenarios, routing, a one-road demo-walk control,
rerouting and simulated arrival confirmation.

## Current system limits

The local route planner uses deterministic, risk-weighted graph search. It
avoids simulated hazard intersections and closed roads; it does not call an
external Gemini/OpenAI service. Travel-mode times are demonstration estimates
over the same synthetic road graph. Live disaster data, verified emergency
facilities, vehicle-specific road rules, FCM notifications and
government-grade dispatch/authentication must be integrated and validated
before operational use.

## Python AI component

The Python component covers data ingestion, feature engineering, hazard
prediction experiments, risk scoring and GIS output schemas. Workflow:
**PERCEIVE → PREDICT → ASSESS → DECIDE → ROUTE → ADAPT**. Its model experiments
are separate from the deterministic mobile/browser training route engine.

---

### Python component structure

```text
AEI/
├── data/
│   ├── raw/            Real downloaded datasets (not committed to git)
│   ├── processed/      Cleaned, feature-engineered data (reproducible)
│   └── simulated/      SYNTHETIC test fixtures only
├── notebooks/          Exploratory analysis notebooks
├── scripts/
│   └── demo_pipeline.py  End-to-end pipeline demonstration
├── src/
│   ├── data_pipeline/
│   │   ├── ingestion.py          Load + validate raw data
│   │   ├── cleaning.py           Imputation, deduplication, clipping
│   │   └── feature_engineering.py  Composite + scaled features
│   ├── prediction/
│   │   ├── train.py              Model training (Milestone 2)
│   │   ├── evaluate.py           Evaluation metrics (Milestone 2)
│   │   ├── predict.py            Inference (Milestone 2)
│   │   └── model_loader.py       Load saved model artefacts (Milestone 2)
│   ├── risk_engine/
│   │   ├── scoring.py            Hazard → risk score (Milestone 2)
│   │   └── validation.py         Risk-output validation (Milestone 2)
│   └── integration/
│       ├── schemas.py            Pydantic output schemas for GIS contract
│       └── export.py             CSV / JSON export (Milestone 2)
├── models/             Saved model artefacts (not committed to git)
├── tests/
│   ├── conftest.py
│   ├── fixtures/
│   │   └── make_synthetic_fixture.py
│   ├── test_ingestion.py
│   ├── test_cleaning.py
│   ├── test_feature_engineering.py
│   └── test_schemas.py
├── pytest.ini
├── requirements.txt
└── README.md
```

---

## Setup

### Requirements

- Python 3.11 or higher
- Windows / Linux / macOS

### Install dependencies

```bash
cd AEI
pip install -r requirements.txt
```

Geospatial libraries (`rasterio`, `netCDF4`) are only needed when you work
with DEM or IMD NetCDF data. The core pipeline and tests work with pandas
and scikit-learn only.

---

## Running the pipeline

### Run the end-to-end demo on synthetic data

```bash
python scripts/demo_pipeline.py
```

**Warning:** this demo uses SYNTHETIC data only.
The numbers it prints are not real accuracy scores.

### Run tests

```bash
pytest
```

With coverage:

```bash
pytest --cov=src --cov-report=term-missing
```

Run only fast unit tests (skip slow/integration markers):

```bash
pytest -m "not slow and not integration"
```

---

## Data sources

### Candidate sources investigated in Milestone 1

| Source | Type | Resolution | Target variable | Status |
|---|---|---|---|---|
| Kaggle Playground S4E5 | SYNTHETIC tabular | Per event | FloodProbability (0–1) | Schema documented; download required |
| IMD Gridded Rainfall | REAL NetCDF | 0.25° daily | rainfall_mm | Ingestion code ready; download required |
| Copernicus DEM GLO-30 | REAL GeoTIFF | 30 m | elevation_m | Ingestion code ready; registration required |
| WorldPop India | ESTIMATED GeoTIFF | 100 m | population/pixel | For evacuation demand, not flood physics |
| OpenStreetMap India | REAL | Variable | Road network | Teammate's responsibility |

### Download instructions

**Kaggle Playground S4E5**

1. Go to https://www.kaggle.com/competitions/playground-series-s4e5/data
2. Accept the competition rules and download `train.csv`, `test.csv`.
3. Place them in `data/raw/kaggle_s4e5/`.

**IMD Gridded Rainfall**

1. Go to https://www.imdpune.gov.in/cmpg/Griddata/Rainfall_25_NetCDF.html
2. Register and download annual NetCDF files.
3. Place in `data/raw/imd_rainfall/`.

**Copernicus DEM GLO-30**

1. Register at https://dataspace.copernicus.eu/
2. Download tiles covering your study area.
3. Place in `data/raw/copernicus_dem/`.

---

## Integration contract with GIS module

**Contract version:** `0.1.0`

The GIS routing engine consumes two output types:

### HazardPredictionRecord (JSON / CSV)

| Field | Type | Notes |
|---|---|---|
| `zone_id` | string | Stable