# Simple Invoice Service

Simple Invoice Service is a lightweight full-stack web application for creating and generating PDF invoices.
It is designed as a clean, portfolio-ready tool that demonstrates backend PDF generation, API design,
and a modern frontend workflow.

The frontend provides a minimal interface for entering invoice details,
while the backend processes the data and returns a ready-to-download PDF invoice.

This project focuses on:
- clean project structure
- separation of frontend and backend
- practical API usage
- real-world PDF generation logic

---

## Features

- Create invoice data (client details, items, totals)
- Generate PDF invoices via REST API
- Clean and minimal Next.js user interface
- FastAPI backend with a dedicated PDF engine
- Swagger documentation for easy API testing

-------------------------------------------------------------------------------------------------

▶ Run the Project Locally (Windows)
1️⃣ Backend (FastAPI)

Open PowerShell and run:

 cd simple_invoice_service

    .\.venv\Scripts\Activate.ps1

     pip install -r requirements.txt

     uvicorn backend_app.invoice_api_app:invoice_app --reload --port 8099

-------

Backend will be available at:

API: http://127.0.0.1:8099

Swagger UI: http://127.0.0.1:8099/docs

-------

If your FastAPI instance is named app instead of invoice_app,
use:

     uvicorn backend_app.invoice_api_app:app --reload --port 8099

-------------------------------------------------------------------------------------------------

2️⃣ Frontend (Next.js)

Open a new PowerShell window and run:

 cd simple_invoice_service\invoice-frontend

     npm install
     npm run dev


Frontend will be available at:

UI: http://127.0.0.1:3000

-------

⚠️ Requirements
Backend

Python 3.11+

Virtual environment (.venv)

Packages listed in requirements.txt

Frontend

Node.js 18+

npm

-------------------------------------------------------------------------------------------------


🔌 Ports
Service	Port
Backend	8099
Frontend	3000
📁 Notes

.venv, node_modules, and .next are ignored by Git

Environment variables should be stored in .env (not committed)

Use .env.example for reference if needed