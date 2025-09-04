# ML Toxicity Service (FastAPI)

## Setup
```bash
cd ml
python -m venv .venv
# activate the venv:
#   Windows: .venv\Scripts\activate
#   macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

# Train a tiny demo model (creates model.joblib)
python train.py

# Run the service
uvicorn service:app --host 127.0.0.1 --port 8000 --reload
```

The service exposes:
- `GET /` -> `{ "status": "ok" }`
- `POST /predict` with body `{ "text": "your message" }` -> `{ "toxic_prob": 0..1 }`
