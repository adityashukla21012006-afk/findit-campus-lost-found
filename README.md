# FindIt — Smart Campus Lost & Found Portal

FindIt is a full-stack campus lost-and-found web application built with React, Vite, FastAPI, SQLAlchemy, and PostgreSQL. It allows students and staff to report lost or found belongings, search and filter active listings, view deterministic potential matches, and submit private ownership claims reviewed by campus administrators.

## Key Features

- **User authentication:** Registration and sign-in backed by Argon2 password hashing and expiring HS256 JWT tokens kept in memory on the frontend.
- **Lost and found reports:** Create, browse, filter (name, type, category, location), edit, and delete active item reports.
- **Privacy by default:** Reporter contact details are stored on the server and excluded from public `ItemOut` responses. Ownership claim details are visible only to the claimant and administrators.
- **Explainable matching:** Lost reports are compared against active found reports using a deterministic score based on name overlap (up to 40 pts), category (30 pts), location (20 pts), and date proximity within 3 days (10 pts). Matches scoring 60 or higher are shown with reasons.
- **Administrator workflow:** Dashboard counts, user list, report moderation, and claim review enforcing valid transitions (`pending` → `approved` or `rejected`; `approved` → `returned`).

## Project Structure

```text
findit/
├── .github/workflows/ci.yml
├── backend/
│   ├── app/
│   │   ├── api/            # FastAPI routers and auth/DB dependencies
│   │   ├── core/           # Environment config, Argon2 hashing, JWT helpers
│   │   ├── database/       # SQLAlchemy engine/session and schema initializer
│   │   ├── models/         # ORM entities (User, Item, Claim)
│   │   ├── schemas/        # Pydantic request/response schemas
│   │   ├── services/       # Matching logic and CLI admin creation
│   │   └── main.py         # Application entry point and /api/health
│   ├── migrations/         # PostgreSQL reference schema DDL
│   ├── tests/              # Isolated Pytest API test suite
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── public/             # Static assets (favicon)
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── context/        # In-memory AuthContext
│   │   ├── layouts/        # AppLayout shell (sidebar + topbar)
│   │   ├── pages/          # Application views
│   │   ├── services/       # Axios API client
│   │   ├── utils/          # Constants and error/date helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── Dockerfile
│   ├── index.html
│   ├── nginx.conf
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── api-documentation.md
│   ├── architecture.md
│   ├── database-design.md
│   ├── devops-workflow.md
│   └── testing-report.md
├── .env.example
├── .gitignore
├── docker-compose.yml
├── LICENSE
└── README.md
```

## Repository

GitHub: https://github.com/adityashukla21012006-afk/findit-campus-lost-found

## Quick Start (Docker Compose)

Prerequisites: Docker Desktop (with Compose v2).

1. Copy `.env.example` to `.env` and replace placeholder secrets with random values:

   ```powershell
   Copy-Item .env.example .env
   ```

   Generate a random secret in PowerShell:

   ```powershell
   $bytes = New-Object byte[] 32
   [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
   [BitConverter]::ToString($bytes).Replace('-', '')
   ```

2. Build and start PostgreSQL, the FastAPI backend, and the Nginx-served React frontend:

   ```powershell
   docker compose up --build
   ```

3. Open `http://localhost:3000`. Interactive API docs are available on the backend inside the Docker network at port `8000` (not exposed directly to the host).

4. Create a local administrator account explicitly (prompts for email and a 12+ character password):

   ```powershell
   docker compose exec backend python -m app.services.create_admin
   ```

5. Useful lifecycle commands:

   ```powershell
   docker compose ps
   docker compose logs -f backend
   docker compose down        # Stops containers, preserves PostgreSQL volume
   docker compose down -v     # Deletes PostgreSQL data volume
   ```

## Local Development (Without Docker)

### Backend (FastAPI + SQLite by default)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$env:JWT_SECRET = [BitConverter]::ToString($bytes).Replace('-', '')
python -m app.database.init_db
uvicorn app.main:app --reload
```

- API base URL: `http://localhost:8000/api`
- Health check: `http://localhost:8000/api/health`
- Swagger UI: `http://localhost:8000/docs`

Run backend tests (uses isolated in-memory SQLite):

```powershell
cd backend
python -m pytest -v
```

### Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Vite serves the frontend on `http://localhost:3000` and proxies `/api` requests to `http://localhost:8000`.

Build for production:

```powershell
cd frontend
npm run build
```

## Documentation

- [Architecture](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [API Documentation](docs/api-documentation.md)
- [DevOps Workflow](docs/devops-workflow.md)
- [Testing Report](docs/testing-report.md)

## License

Licensed under the [MIT License](LICENSE).
