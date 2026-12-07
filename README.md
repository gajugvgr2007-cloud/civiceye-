# CivicEye – Geo-Tagged Urban Infrastructure Reporting System
Mini Project, 5th Sem CSE, AITM Belagavi | SDG 11 – Sustainable Cities and Communities

Citizens upload a hazard photo with GPS. A custom-trained YOLOv8n model verifies and classifies the hazard, duplicate reports within 25 m are merged into one issue, and a severity score builds a priority list and map for municipal teams.

## Folder structure
```
civiceye/
├── README.md
├── .gitignore
├── start_civiceye.bat                 One-click Windows demo launcher (Backend + Frontend)
├── backend/                           FastAPI + SQLite
│   ├── requirements.txt
│   ├── .env.example                   Copy to .env
│   ├── app/
│   │   ├── main.py                    API endpoints + CORS + /uploads static mount
│   │   ├── models.py                  SQLAlchemy tables (Issue, Report)
│   │   ├── schemas.py                 Pydantic request / response schemas
│   │   ├── detector.py                YOLOv8n wrapper (+ mock mode)
│   │   ├── geo.py                     Haversine distance, severity score, priority
│   │   └── database.py                SQLite engine & session
│   └── tests/test_geo.py
├── frontend/                          React + Vite + Tailwind CSS + Leaflet PWA
│   ├── package.json
│   ├── vite.config.js                 PWA manifest & Workbox service worker config
│   ├── tailwind.config.js
│   ├── index.html
│   ├── .env.example
│   ├── public/
│   │   ├── icon.svg
│   │   └── icons/                     PWA PNG icons (192x192, 512x512, maskable)
│   └── src/
│       ├── api.js                     Dynamic API client (VITE_API_BASE_URL or host:8000)
│       ├── App.jsx                    Router for / and /admin
│       ├── utils/mapIcons.js          Custom SVG Leaflet markers
│       ├── components/
│       │   ├── Navbar.jsx             Live /health badge + navigation
│       │   ├── PhotoCaptureCard.jsx   Mobile camera + gallery/drag-drop preview
│       │   ├── LocationCard.jsx       Auto-GPS + interactive Belagavi OpenStreetMap pin
│       │   ├── VerificationReceipt.jsx
│       │   └── IssueDetailModal.jsx   Merged citizen reports inspection drawer
│       └── pages/
│           ├── CitizenReportPage.jsx  Citizen Report Portal (/)
│           └── AdminDashboardPage.jsx Municipal Admin Priority Dashboard (/admin)
├── ml/
│   ├── CivicEye_YOLOv8_Training.ipynb Google Colab training notebook
│   └── weights/best.pt                Trained YOLOv8n model weights
├── uploads/                           Photos saved by the API (gitignored)
└── docs/                              Training curves, confusion matrix, report & PPT
```

## YOLOv8n Model Performance (Test Set)
Trained `ml/weights/best.pt` evaluated on the pothole detection test split:
- **Precision:** `0.860`
- **Recall:** `0.785`
- **mAP@0.5:** `0.861`
- **mAP@0.5:0.95:** `0.462`

## Quick Launch (Windows Demo)
Double-click **`start_civiceye.bat`** in the `civiceye/` root folder. It opens two terminals:
1. FastAPI backend (`0.0.0.0:8000`) inside `backend/` using the Python virtual environment at `..\.venv\Scripts\python.exe` (relative to `civiceye/`, i.e. `..\..\.venv\Scripts\python.exe` from `backend/`).
2. Vite PWA dev server (`--host 0.0.0.0 --port 5173`) inside `frontend/`.

Once running:
- **Citizen Report Portal:** `http://localhost:5173/` (or `http://<your-laptop-ip>:5173/` from a phone on the same Wi-Fi/hotspot)
- **Admin Priority Dashboard:** `http://localhost:5173/admin`
- **FastAPI Interactive Docs:** `http://127.0.0.1:8000/docs`
- **Demo Admin Key (`X-Admin-Key`):** `civiceye2026` (configured via `ADMIN_KEY` in `backend/.env`)

## Manual Setup (Backend + Frontend)
### Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python tests\test_geo.py
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
Set `DETECTOR_MODE=yolo` in `backend/.env` to use `ml/weights/best.pt`, or `DETECTOR_MODE=mock` to test without PyTorch inference.

### Frontend
```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0 --port 5173
```

## Endpoints
| Method | URL | Purpose |
|---|---|---|
| POST | `/report` | Upload photo + latitude + longitude (+ description) |
| GET | `/issues` | List issues, highest severity first (`?status=` `?priority=`) |
| GET | `/issues/{id}` | One issue with all its merged reports |
| PATCH | `/issues/{id}/status` | Admin: Reported / In Progress / Resolved (header `X-Admin-Key`) |
| GET | `/stats` | KPI counts for dashboard cards |
| GET | `/health` | Check the server and detector mode (`yolo` / `mock`) |

## Test the 25 m duplicate rule
1. Submit a pothole photo at latitude `15.8497`, longitude `74.4977` → new issue created.
2. Submit another photo at latitude `15.8498`, longitude `74.4977` (~11 m away) → `is_duplicate: true`, `report_count` increments.
3. Submit a photo at latitude `15.8510`, longitude `74.4977` (~145 m away) → a new, separate issue created.

## Severity score (0–100)
`40% × model confidence + 35% × hazard size (full marks at 10% of the photo) + 25% × duplicates (full marks at 5 reports)`
High ≥ 66, Medium ≥ 33, otherwise Low.
