# 🧠 DataPilot — AutoML Platform

> Upload a CSV dataset → Get a fully trained ML pipeline + Orange3 workflow in minutes.

DataPilot is a production-ready, web-based AutoML platform that acts as a **virtual data scientist**. It automatically validates your data, runs exploratory analysis, trains multiple models with hyperparameter tuning, evaluates them, generates rich visualizations, and exports the entire pipeline as an **Orange3 `.ows` workflow** you can open and extend visually.

---

## 📸 What It Does

```
CSV Upload
  → Schema Validation
  → Automated EDA (correlation heatmaps, distributions, outlier plots)
  → Missing value imputation + encoding + scaling
  → AutoML: trains 4–5 models with Optuna hyperparameter tuning
  → Cross-validation + evaluation (Accuracy, F1, ROC AUC / RMSE, R², MAE)
  → Best model selection
  → Feature importance + confusion matrix + ROC curve
  → Orange3 .ows workflow export
```

---

## 🗂️ Project Structure

```
datapilot/
├── backend/
│   ├── main.py                          # FastAPI app entry point
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── pytest.ini
│   │
│   ├── api/routes/
│   │   ├── dataset.py                   # POST /upload-dataset, GET /dataset-summary
│   │   ├── automl.py                    # POST /run-automl, GET /job-status
│   │   ├── results.py                   # GET /model-results, GET /visualizations
│   │   └── workflow.py                  # GET /download-workflow, GET /workflow-info
│   │
│   ├── services/
│   │   ├── data_ingestion.py            # Upload, validate, metadata extraction
│   │   ├── eda_engine.py                # Automated EDA + visualization generation
│   │   └── preprocessing.py            # Imputation, encoding, scaling, splitting
│   │
│   ├── ml_pipeline/
│   │   ├── automl_engine.py             # Multi-model training + Optuna tuning
│   │   ├── visualization_generator.py   # Confusion matrix, ROC, feature importance
│   │   └── pipeline_orchestrator.py     # Coordinates all pipeline steps
│   │
│   ├── workflow_generator/
│   │   └── orange_generator.py          # Generates Orange3 .ows XML files
│   │
│   ├── schemas/
│   │   └── models.py                    # Pydantic models
│   │
│   ├── utils/
│   │   ├── config.py                    # Pydantic settings
│   │   └── job_state.py                 # In-memory job registry
│   │
│   └── tests/
│       ├── conftest.py
│       ├── test_data_ingestion.py
│       ├── test_preprocessing.py
│       ├── test_automl_engine.py
│       ├── test_workflow_generator.py
│       └── test_api.py
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── index.css
│   │   ├── pages/
│   │   │   ├── UploadPage.jsx           # Drag-and-drop upload + column config
│   │   │   ├── PipelinePage.jsx         # Live progress tracker
│   │   │   ├── ResultsPage.jsx          # Tabbed results: models, features, charts
│   │   │   └── EDAPage.jsx              # Dataset explorer
│   │   ├── components/layout/
│   │   │   └── Layout.jsx               # Sidebar + top bar
│   │   └── services/
│   │       └── api.js                   # Axios API layer
│   ├── Dockerfile
│   ├── Dockerfile.dev
│   ├── nginx.conf
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── sample_datasets/
│   ├── iris_sample.csv                  # 150-row classification (3 species)
│   ├── housing_regression.csv           # 200-row regression (house prices)
│   └── customer_churn.csv               # 300-row classification (churn)
│
├── docker-compose.yml                   # Production stack
├── docker-compose.dev.yml               # Dev override (hot reload)
├── .env.example
└── .gitignore
```

---

## 🚀 Quick Start (Docker — Recommended)

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) 24+
- [Docker Compose](https://docs.docker.com/compose/) v2+

### 1. Clone and configure
```bash
git clone https://github.com/your-org/datapilot.git
cd datapilot
cp .env.example .env          # Tweak OPTUNA_TRIALS / CV_FOLDS if desired
```

### 2. Build and start
```bash
docker-compose up --build
```

This starts three services:
| Service  | URL                         | Description             |
|----------|-----------------------------|-------------------------|
| Frontend | http://localhost:3000       | React UI                |
| Backend  | http://localhost:8000       | FastAPI + ML engine     |
| Redis    | localhost:6379              | Job state (internal)    |

### 3. Open the app
Navigate to **http://localhost:3000**, drop in a CSV from `sample_datasets/`, and click **Launch AutoML Pipeline**.

---

## 💻 Local Development (No Docker)

### Backend

```bash
cd backend

# Create virtual environment
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create data directories
mkdir -p data/uploads data/outputs/visualizations data/workflows

# Start Redis (required — or use Docker just for Redis)
docker run -d -p 6379:6379 redis:7-alpine

# Run the API server
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

API docs available at: http://localhost:8000/docs

### Frontend

```bash
cd frontend

npm install
npm run dev
```

Frontend available at: http://localhost:3000

---

## 🧪 Running Tests

```bash
cd backend
source .venv/bin/activate

# Run all tests
pytest

# Run with coverage
pytest --cov=. --cov-report=term-missing

# Run specific test file
pytest tests/test_api.py -v
pytest tests/test_preprocessing.py -v
pytest tests/test_workflow_generator.py -v
```

### Test Coverage
| Module                    | Tests                                        |
|---------------------------|----------------------------------------------|
| `data_ingestion.py`       | Metadata, column types, problem detection, validation |
| `preprocessing.py`        | Shapes, NaN handling, label encoding, column exclusion |
| `automl_engine.py`        | Model training, metric fields, sorting, feature importance |
| `orange_generator.py`     | File creation, XML structure, node/link validity |
| `test_api.py`             | All REST endpoints via FastAPI TestClient    |

---

## 📡 API Reference

### Upload Dataset
```http
POST /api/upload-dataset
Content-Type: multipart/form-data

file: <your_file.csv>
```
**Returns:** Dataset metadata (rows, columns, types, target column, problem type)

---

### Start AutoML Pipeline
```http
POST /api/run-automl
Content-Type: application/json

{
  "dataset_id": "uuid-from-upload",
  "target_column": "churn",
  "problem_type": "classification",   // optional: auto-detected if omitted
  "exclude_columns": ["id", "name"]   // optional
}
```
**Returns:** `{ "job_id": "...", "status": "pending" }`

---

### Poll Job Status
```http
GET /api/job-status/{job_id}
```
**Returns:** `{ job_id, status, progress (0-100), current_step, steps_completed, error }`

---

### Get Model Results
```http
GET /api/model-results/{job_id}
```
**Returns:** Full results including all model metrics, best model, feature importance, preprocessing steps.

---

### Get Visualizations
```http
GET /api/visualizations/{job_id}
```
**Returns:** Map of chart names to image URLs (served from `/static/`).

---

### Download Orange3 Workflow
```http
GET /api/download-workflow/{job_id}
```
**Returns:** `.ows` file download. Open in Orange3.

---

### Get Workflow Info
```http
GET /api/workflow-info/{job_id}
```
**Returns:** Filename, size, download URL, usage instructions.

---

## 🍊 Using the Orange3 Workflow

1. Install Orange3: https://orangedatamining.com/download/
2. In DataPilot, complete a pipeline run and click **Download .ows Workflow**
3. Open Orange3 → File → Open → select the `.ows` file
4. The workflow includes:
   - **File** widget (pre-pointed at your dataset)
   - **Preprocess** widget
   - **Distributions** + **Scatter Plot** for EDA
   - **Top 3 models** as learner widgets
   - **Test & Score** for cross-model evaluation
   - **Confusion Matrix** + **ROC Analysis** (classification)
   - **Predictions** widget for per-row output

---

## 🤖 Supported Models

### Classification
| Model              | Tuned Parameters                              |
|--------------------|-----------------------------------------------|
| Logistic Regression | Regularization (default)                     |
| Random Forest      | n_estimators, max_depth, min_samples_split    |
| Gradient Boosting  | n_estimators, learning_rate, max_depth        |
| SVM (RBF)          | Default (fast baseline)                       |
| KNN                | n_neighbors=5 (fast baseline)                 |

### Regression
| Model                    | Tuned Parameters                         |
|--------------------------|------------------------------------------|
| Ridge Regression         | Default                                  |
| Random Forest Regressor  | n_estimators, max_depth                  |
| Gradient Boosting Reg.   | n_estimators, learning_rate, max_depth   |
| SVR (RBF)                | Default                                  |

All tree-based models use **Optuna** for hyperparameter tuning with configurable trial count.

---

## ⚙️ Configuration

Set in `.env` or as Docker environment variables:

| Variable          | Default | Description                              |
|-------------------|---------|------------------------------------------|
| `OPTUNA_TRIALS`   | `30`    | Tuning trials per model (20=fast, 50=thorough) |
| `CV_FOLDS`        | `5`     | Cross-validation folds                   |
| `TEST_SIZE`       | `0.2`   | Train/test split ratio                   |
| `MAX_FILE_SIZE_MB`| `100`   | Max CSV upload size                      |
| `RANDOM_STATE`    | `42`    | Reproducibility seed                     |
| `DEBUG`           | `false` | Enable verbose logging                   |

---

## 📊 Sample Datasets

Three datasets are included in `sample_datasets/` for immediate testing:

| File                      | Task           | Rows | Target       |
|---------------------------|----------------|------|--------------|
| `iris_sample.csv`         | Classification | 150  | `species`    |
| `housing_regression.csv`  | Regression     | 200  | `price`      |
| `customer_churn.csv`      | Classification | 300  | `churn`      |

---

## 🏗️ Architecture Notes

**Pipeline execution** runs in a FastAPI `BackgroundTask` (thread pool). For production at scale, swap `background_tasks.add_task(...)` in `api/routes/automl.py` with a Celery task — the Redis service is already wired in `docker-compose.yml`.

**Job state** is stored in an in-memory singleton (`utils/job_state.py`). For multi-worker deployments, replace with a Redis-backed store using `redis-py`.

**Visualizations** are saved as PNG files served via FastAPI `StaticFiles`. Paths are returned as URLs in the API response and rendered directly in the React frontend.

---

## 🐳 Production Deployment

```bash
# Build production images
docker-compose build

# Start in detached mode
docker-compose up -d

# View logs
docker-compose logs -f backend

# Scale backend workers (stateless, safe to scale)
docker-compose up -d --scale backend=3
```

For HTTPS, place an Nginx reverse proxy or Traefik in front of the stack.

---

## 📝 License

MIT License — see `LICENSE` file.
