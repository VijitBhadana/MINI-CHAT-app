from fastapi import FastAPI
from pydantic import BaseModel
import joblib
import os

MODEL_PATH = os.environ.get("MODEL_PATH", "model.joblib")

app = FastAPI(title="Toxicity Service", version="1.0")

model = joblib.load(MODEL_PATH)

class PredictIn(BaseModel):
    text: str

class PredictOut(BaseModel):
    toxic_prob: float

@app.get("/")
def root():
    return {"status": "ok"}

@app.post("/predict", response_model=PredictOut)
def predict(payload: PredictIn):
    text = payload.text or ""
    prob = model.predict_proba([text])[0][1]  # probability of class 1 (toxic)
    return {"toxic_prob": float(prob)}
