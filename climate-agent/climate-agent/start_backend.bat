@echo off
echo === Climate Simulation Agent - Backend Setup ===
cd /d "%~dp0backend"

echo Installing dependencies...
pip install -r requirements.txt

echo Generating datasets...
python generate_data.py

echo Training ML models...
python train_models.py

echo Starting FastAPI server...
uvicorn main:app --reload --host 0.0.0.0 --port 8000
