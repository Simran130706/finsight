# FinSight – Bank Transaction Monitoring Platform

## 1. Purpose & Core Business Value
**FinSight** is a specialized enterprise-grade platform used by bank analysts to monitor live transaction activity, definitively detect suspicious behavior, and visually investigate high-risk financial anomalies in real-time.

Going beyond generic analytics, FinSight is strictly engineered for:
- Detecting **suspicious transactions** via configurable deterministic rule-sets.
- Generating immediate, actionable **risk alerts**.
- Providing deep **transaction investigation** panels to contextualize fraud.
- Uncovering hidden **behavioral patterns** across massive data lakes.

---

## 2. Core Feature Specifications

### 2.1 Authentication System (RBAC)
The platform is locked behind a strict JWT Authentication layer. Roles are natively enforced at the FastAPI dependency injection level.
- **Analyst:** Can view analytics dashboards and read alerts.
- **Risk Officer:** Can investigate alerts, flag accounts, and modify risk statuses.
- **Admin:** Can trigger ETL data pipelines, manage the data warehouse, and purge data.

### 2.2 Transaction Data Ingestion
Users can natively stream large banking datasets (CSV/JSON) directly into the staging layer.
The ingestion controller automatically validates the dataset schema and stores the raw binary data synchronously into `staging_transactions` without blocking the main event loops.

### 2.3 ETL Data Processing Pipeline
The core ETL pipeline orchestrates dirty operational transactions into clean analytical dimensions:
- **Extract:** Pulls raw queues from the Staging database.
- **Transform:**
  - Patches null schema voids.
  - Normalizes string encodings and timestamps (`ISO 8601`).
  - Standardizes currency representations into `₹ INR`.
  - Calculates dynamic transactional velocity (e.g., >5 transfers per hour).
- **Load:** Upserts validated records into the Centralized Data Warehouse Star Schema.

### 2.4 Deterministic Risk Scoring Engine
The platform bypasses opaque "black-box" ML scoring for deterministic, strictly auditable banking rules.
**Active Risk Rules:**
- Transaction Volume > `₹ 200,000` $\rightarrow$ **+3 Points**
- Transaction originating from a `New/UNKNOWN` Location $\rightarrow$ **+2 Points**
- Velocity exceeds `5` transactions within 1 hour $\rightarrow$ **+2 Points**
- Transaction occurs during highly unusual hours (`12 AM - 5 AM`) $\rightarrow$ **+1 Point**

Any transaction accumulating a total `Risk Score ≥ 6.0` automatically generates a critical alert and is classified as potentially fraudulent.

### 2.5 Real-Time Suspicious Transaction Alerts
FinSight natively binds to `WebSockets` via FastAPI, streaming active operations into the Risk Monitoring Dashboard without manual polling. Analysts instantly see flagged accounts and extreme anomalies visually pulse on the UI.

### 2.6 Transaction Investigation Panel
The platform incorporates dedicated investigation logs. Analysts can isolate an account, reviewing:
- Underlying risk triggers (`Geolocation`, `Velocity`, `High Amount`).
- Historical transaction frequencies mapping back to the customer model.
- The ability to freeze, monitor, or review the account status interactively.

### 2.7 Interactive Analytics Dashboard
A visually immersive Next.js/Recharts React dashboard explicitly models operational intelligence:
- **Total Transactions & Active Alerts:** Top-level metrics.
- **Transaction Volume Over Time:** Highlights sudden macro-spikes in activity via Area charts.
- **High Risk Transactions by Region:** Identifies geographic risk clusters via Bar distributions.
- **Custom Query Builder:** Allows ad-hoc SQL aggregation executions mapping Dimensions (e.g., Region, Type) against Metrics (e.g., SUM, AVG).

### 2.8 Optimized Data Warehouse Structure
The analytical environment utilizes a highly optimized **Star Schema**:
- **Fact Table:** `fact_transactions` (Stores measurable data: amounts, risk points, boolean fraud flags).
- **Dimension Tables:** `dim_customers`, `dim_accounts`, `dim_locations`, `dim_time`. By decoupling time and location into dimensions, complex chronologic and geographic aggregations compute in milliseconds.

### 2.9 System Monitoring Health Check
A dedicated operational dashboard tracks the internal engineering metrics of the platform:
- Live Pipeline Runtime executions (measured in milliseconds).
- Datasets processed and `Pending Queue Sizes`.
- Extracted Data Quality scores (Nulls patched, Duplicates caught).
- Overall Backend Service API Latency.

---

## 3. Technology Stack Foundation
- **Frontend Architecture:** Next.js 15 (React 19), strictly typed with TypeScript.
- **Aesthetic Engine:** TailwindCSS v4 natively fused with Framer Motion for cinematic micro-interactions.
- **Backend API:** Python FastAPI featuring Pydantic schema validation.
- **Data Engineering:** Pandas & NumPy integrated with SQLAlchemy ORM.
- **Operational Database:** PostgreSQL (or SQLite local) connected via ASGI drivers mapping Star Schemas.

---

## 4. Run Locally
To boot up the monitoring platform:

**1. Launch the Backend API & WebSockets**
```bash
cd backend
python -m venv venv
venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

**2. Launch the Frontend Interface**
```bash
cd frontend
npm install
npm run dev
```

The Risk Architecture will initialize visually at `http://localhost:3000`.
