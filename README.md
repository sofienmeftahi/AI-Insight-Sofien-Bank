# AI-Powered Logistics Analytics Dashboard

An end-to-end analytics platform for logistics decision-making, combining:
- Natural language Q&A (AI assistant -> SQL -> insights)
- Visual analytics builder (drag/drop fields -> query -> chart)
- Secure authentication and session handling
- Executive-friendly dashboards and KPI views

This project is split into:
- `client` (React + Vite + Tailwind + Recharts)
- `backend` (FastAPI + SQL/Fabric integration + LLM orchestration)

---

## 1) What This Platform Does

The platform lets business users ask questions in plain language, for example:
- "Show total profit by year"
- "Top 10 products by revenue"
- "Monthly late risk trend"

The backend interprets the question, generates safe read-only SQL, runs it against Microsoft Fabric data warehouse, and returns:
- a textual insight
- result rows
- chart type suggestion
- generated SQL for transparency

It also provides an Analytics Builder page for structured reporting without writing SQL manually.

---

## 2) Key Features

- **AI Assistant (NL -> SQL)**
  - Intent classification
  - Metric/grouping/filter extraction
  - Confidence scoring (`high` / `medium` / `low`)
  - Ambiguity warnings + clarification prompts

- **Analytics Builder**
  - Semantic model field discovery from warehouse schema
  - Drag/drop rows and measures
  - Aggregations (`sum`, `avg`, `min`, `max`, `count`)
  - Report canvas with visual tiles and saved reports

- **Charting**
  - Bar, Line, Area, Pie, Donut, Scatter, Radar, Composed, Treemap, Funnel, KPI, Table, Map-like scatter fallback
  - Better validation for incompatible chart/field combinations
  - Improved tooltip formatting and empty states

- **Authentication**
  - Signup/login/me/logout endpoints
  - Session persistence on frontend

- **Safety**
  - SQL safety policy enforces read-only behavior
  - DML/DDL-like queries are blocked

---

## 3) Tech Stack

### Frontend
- React 19
- Vite 8
- Tailwind CSS
- Recharts
- React Router
- Lucide Icons

### Backend
- FastAPI
- Uvicorn
- pyodbc
- python-dotenv
- requests / google-genai (LLM providers)
- passlib (auth password hashing)

### Data + AI
- Microsoft Fabric Warehouse (ODBC)
- LLM providers (Groq / Gemini / Ollama fallback)

---

## 4) Project Structure

```text
Asofien_pfe/
  client/
    src/
      components/
      config/
      context/
      features/
        chat/
        analytics-builder/
      hooks/
      pages/
  backend/
    api/
    schemas/
    services/
    evals/
```

---

## 5) Local Setup (Windows / PowerShell)

## Prerequisites
- Node.js 18+
- Python 3.11+
- ODBC Driver 17 or 18 for SQL Server
- Access to your Fabric warehouse

## Clone and install

### Frontend
```powershell
cd client
npm install
```

### Backend
```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
```

---

## 6) Environment Variables

Create `backend/.env` with your own values:

```env
FABRIC_SERVER=...
FABRIC_DATABASE=...
GROQ_API_KEY=...
GROQ_URL=https://api.groq.com/openai/v1/chat/completions
GROQ_MODEL=llama-3.3-70b-versatile
```

Optional:
```env
SQL_ODBC_DRIVER=ODBC Driver 18 for SQL Server
GEMINI_API_KEY=...
OLLAMA_URL=http://127.0.0.1:11434/api/generate
OLLAMA_MODEL=llama3.1:8b
```

Frontend API base URL (`client/.env`):

```env
VITE_API_BASE_URL=http://127.0.0.1:8040
```

Security note:
- Do not commit real API keys or production credentials.
- Rotate any exposed keys immediately.

---

## 7) Run the App

### Start backend
```powershell
cd backend
.\venv\Scripts\python -m uvicorn main:app --reload --port 8040
```

### Start frontend
```powershell
cd client
npm run dev
```

Open:
- Frontend: `http://localhost:5173`
- Backend health: `http://127.0.0.1:8040/health`

---

## 8) API Overview

- `POST /api/chat`
  - Input: `{ "question": "..." }`
  - Output core: `text`, `data`, `chartType`, `sql`
  - Output meta: `confidence`, `warnings`, `assumptions`, `ambiguity`, `clarificationPrompt`

- `GET /api/analytics/fields`
  - Returns dimensions/measures/tables for Analytics Builder

- `POST /api/analytics/query`
  - Runs builder query from selected fields

- `POST /auth/signup`
- `POST /auth/login`
- `GET /auth/me`
- `POST /auth/logout`

---

## 9) Evaluation / Regression

A lightweight prompt evaluator is included:

```powershell
cd backend
python evals\evaluate_prompts.py
```

It checks example business prompts for SQL intent quality and reports pass/fail summary.

---

## 10) Troubleshooting

- **`ERR_CONNECTION_REFUSED`**
  - Usually frontend or backend dev server is down.
  - Verify both are running and ports are correct (`5173`, `8040`).

- **`Failed to fetch` in chat**
  - Backend unreachable or API base URL mismatch.
  - Check `VITE_API_BASE_URL` and backend logs.

- **ODBC driver errors**
  - Install SQL Server ODBC Driver 17/18.

- **Authentication/LLM errors**
  - Verify env keys and connectivity.

---

## 11) Screenshots (For LinkedIn/GitHub)

Recommended screenshots to include:
- Login page
- AI Assistant with generated SQL panel
- Analytics Builder with chart
- Report canvas with multiple visuals

Place images under:
- `docs/images/` (recommended)

Then embed in README:
```md
![AI Assistant](docs/images/ai-assistant.png)
```

---

## 12) Roadmap

- Better schema-grounded semantic parsing
- More robust ambiguity resolution and guided clarifications
- Expanded regression test set with real business scenarios
- Advanced chart styling and auto-layout improvements

---

## 13) Author

Built by Sofien as a graduation/PFE project focused on AI-driven logistics analytics.

