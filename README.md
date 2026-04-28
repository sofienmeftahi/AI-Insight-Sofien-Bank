# 🏦 Amen Bank AI-Insight Assistant

### 🎓 PFE Master Project - 2026

An advanced Banking Analytics platform designed for **Amen Bank Tunisia**, combining Natural Language Processing (NLP) with Business Intelligence (BI) to transform banking data into strategic insights.

---

## 🌟 Overview

This platform allows banking executives to interact with their data using plain language. It automates the process of querying complex banking databases and visualizes the results through interactive, responsive charts.

**Example Queries:**
- *"Total transaction volume by month in 2024"*
- *"Top 5 agencies by total credit amount"*
- *"Approval rate by credit type"*
- *"Compare total balance by zone"*

---

##  Key Features

- ** AI-Powered Analytics (NL-to-SQL)**: Converts English questions into secure, optimized SQL queries using **GPT-4o**.
- **🎤 Voice-to-Text Integration**: Full support for voice commands using the Web Speech API.
- **📊 Smart Responsive Dashboards**: Dynamic chart generation (Bar, Line, Pie, Tables) with Amen Bank branding (Deep Green & Sleek Grey).
- ** Banking-Grade Security**: 
    - SQL Safety Engine to prevent injection and unauthorized data modification.
    - Secure Authentication (Signup/Login) with session persistence.
- ** Docker Ready**: Fully containerized environment for consistent deployment across any machine.

---

##  Tech Stack

### **Frontend**
- **React 19** + **Vite**
- **Tailwind CSS** (Amen Bank Theme)
- **Recharts** (Responsive Data Visualization)
- **Lucide Icons** & **Web Speech API**

### **Backend**
- **FastAPI** (High-performance Python framework)
- **Uvicorn** (ASGI Server)
- **OpenAI / GitHub Models** (GPT-4o Orchestration)
- **SQLite** (Local banking-grade database)

---

## 📦 Quick Start with Docker (Recommended )

To run the entire project (Frontend + Backend) with a single command:

1. **Prerequisites**: Install [Docker Desktop](https://www.docker.com/products/docker-desktop/).
2. **Environment Setup**: Ensure `backend/.env` contains your `GITHUB_TOKEN`.
3. **Run**:
   ```bash
   docker-compose up --build
   ```
4. **Access**:
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:8040`

---

## 🖥️ Manual Setup

### **1. Backend**
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

### **2. Frontend**
```bash
cd client
npm install
npm run dev
```

---

## 📂 Project Structure

```text
AI-Insight-Rayen/
├── client/                 # React Frontend
│   ├── src/features/chat   # Chat & Chart Logic
│   └── src/pages           # Dashboard & UI
├── backend/                # FastAPI Backend
│   ├── api/                # API Endpoints (Auth, Chat)
│   ├── services/           # Core Logic (LLM, SQL, Chart)
│   └── schemas/            # Data Models (Pydantic)
├── data/                   # SQLite Database (amen_bank_lite.db)
└── docker-compose.yml      # Orchestration file
```

---
*Developed for Amen Bank Tunisia - 2026*
