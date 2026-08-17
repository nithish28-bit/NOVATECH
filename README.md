# Wi-Fi Band Analyzer

A comprehensive web-based application for real-time Wi-Fi device discovery, theoretical capability analysis, telemetry collection, RF path-loss modeling, and automated performance diagnostics.

## Project Architecture

```
WIFI_ANALYZER_BANDWIDTH/
├── backend/                  # Python FastAPI Backend
│   ├── main.py               # FastAPI App Entry point & CORS
│   ├── models/               # Pydantic models (Device, Telemetry, Diagnostic)
│   ├── engines/              # Capability Parser, Telemetry Collector, RF Models, Diagnostic Engine
│   ├── routes/               # API Routes (Devices, Telemetry, Diagnostics)
│   ├── data/                 # Sample devices dataset (JSON)
│   ├── requirements.txt      # Python dependencies
│   └── README.md             # Backend Documentation
│
├── frontend/                 # React / Next.js Dashboard Frontend
│   ├── src/                  # Components, Pages, and Hooks
│   ├── public/               # Static assets
│   ├── package.json          # Node dependencies
│   └── tsconfig.json         # TypeScript configuration
│
└── README.md                 # Root Project Documentation
```

## Running the Application

### 1. Backend (FastAPI Server)

```bash
cd backend
python -m venv venv
# Activate virtual environment
# Windows: .\venv\Scripts\Activate.ps1
# Linux/macOS: source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
- API Documentation: [http://localhost:8000/docs](http://localhost:8000/docs)

### 2. Frontend (React / Next.js)

```bash
cd frontend
npm install
npm run dev
```
- Frontend Dashboard: [http://localhost:3000](http://localhost:3000)
