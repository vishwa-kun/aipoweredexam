# AI-Powered Prep & Deploy Portal for Account-Ready Associates

A full-stack enterprise web application for IT service organizations to prepare associates for client accounts based on technical skill requirements, assessments, quick learning modules, and trainer-led mock interviews.

---

## Tech Stack

- **Frontend:** React.js (Vite), Tailwind CSS, React Router, Axios, Recharts, Lucide React, jsPDF
- **Backend:** Node.js, Express.js, REST API, JWT (`jsonwebtoken`), `bcryptjs`
- **Database:** Local PostgreSQL Server (`pg`)

---

## Localhost Setup Instructions

### 1. Prerequisites
- Node.js (v18+ recommended)
- Local PostgreSQL Server running on `localhost:5432`

### 2. Configure Environment Variables

**Backend (`backend/.env`):**
Update `DB_USER` and `DB_PASSWORD` to match your local PostgreSQL credentials:
```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_NAME=prep_deploy_portal
JWT_SECRET=prep_deploy_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

**Frontend (`frontend/.env`):**
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Install Dependencies & Initialize PostgreSQL Database

**Backend:**
```bash
cd backend
npm install
npm run db:init
```
`npm run db:init` executes `backend/database/schema.sql` (creates the `prep_deploy_portal` database and all 15 normalized tables) and seeds realistic sample data (users, client accounts, skills, learning resources, assessments, 25 MCQs, mock interviews, and readiness reports).

**Frontend:**
```bash
cd frontend
npm install
```

### 4. Run the Application Locally

From the **project root directory**, start both Backend (`http://localhost:5000`) and Frontend (`http://localhost:5173`) simultaneously:
```bash
npm run dev
```

*(Or run them individually using `npm run dev --prefix backend` and `npm run dev --prefix frontend`.)*

---

## Seeded Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@prepdeploy.com` | `Admin@123` |
| **Trainer** | `trainer@prepdeploy.com` | `Trainer@123` |
| **Associate (Pending)** | `aarav@prepdeploy.com` | `Associate@123` |
| **Associate (Ready)** | `elena@prepdeploy.com` | `Associate@123` |
