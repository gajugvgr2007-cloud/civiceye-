# CivicEye – Geo-Tagged Urban Infrastructure Reporting System
Mini Project, 5th Sem CSE, AITM Belagavi | SDG 11 – Sustainable Cities and Communities

Citizens upload a hazard photo with GPS. YOLOv8n checks the photo, duplicate reports within 25 m are merged into one issue, and a severity score builds a priority list for city teams.

## Folder structure
```
civiceye/
├── README.md
├── .gitignore
├── backend/                 FastAPI + SQLite
│   ├── requirements.txt
│   ├── .env.example         copy to .env
│   ├── app/
│   │   ├── main.py          API endpoints
│   │   ├── models.py        database tables (Issue, Report)
│   │   ├── schemas.py       request / response shapes
│   │   ├── detector.py      YOLOv8n wrapper (+ mock mode)
│   │   ├── geo.py           haversine, severity score, priority
│   │   └── database.py
│   └── tests/test_geo.py
├── frontend/                React / HTML upload page + dashboard (next step)
├── ml/
│   ├── CivicEye_YOLOv8_Training.ipynb   open in Google Colab
│   └── weights/best.pt      put your trained model here
├── uploads/                 photos saved by the API (not in Git)
└── docs/                    report, PPT, screenshots
```

## Run the backend (Windows)
```
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python tests\test_geo.py
uvicorn app.main:app --reload
```
Open http://127.0.0.1:8000/docs to test every endpoint in the browser.
(Mac/Linux: `source venv/bin/activate` and `cp .env.example .env`.)

`.env` starts with `DETECTOR_MODE=mock`, which fakes a detection so you can test before training is done. After you add `ml/weights/best.pt`, change it to `DETECTOR_MODE=yolo` and restart.

## Endpoints
| Method | URL | Purpose |
|---|---|---|
| POST | `/report` | Upload photo + latitude + longitude (+ description) |
| GET | `/issues` | List issues, highest severity first (`?status=` `?priority=`) |
| GET | `/issues/{id}` | One issue with all its reports |
| PATCH | `/issues/{id}/status` | Admin: Reported / In Progress / Resolved (header `X-Admin-Key`) |
| GET | `/stats` | Counts for dashboard cards |
| GET | `/health` | Check the server and detector mode |

## Test the 25 m duplicate rule
1. In `/docs`, run `POST /report` with a photo, latitude `15.8497`, longitude `74.4977` → new issue.
2. Run it again with latitude `15.8499` (about 22 m away) → `is_duplicate: true`, report_count 2.
3. Run it with latitude `15.8500` (about 33 m away) → a new, separate issue.

## Severity score (0–100)
`40% × model confidence + 35% × hazard size (full marks at 10% of the photo) + 25% × duplicates (full marks at 5 reports)`
High ≥ 66, Medium ≥ 33, otherwise Low.

## Git first commit
```
git init
git add .
git commit -m "Initial CivicEye project structure"
git branch -M main
git remote add origin https://github.com/<your-username>/civiceye.git
git push -u origin main
```
