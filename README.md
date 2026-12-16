# PulseIQ – Full Stack Event Analytics Platform

**Node.js + Express + MongoDB + React + Grok (xAI) Chatbot**

A complete full-stack project for uploading event CSV data, automatic cleaning, analysis dashboards, and an AI chatbot powered by **Grok**.

---

## Features

- **CSV Upload** with automatic data cleaning (missing values, duplicates, bad timestamps, numeric imputation, etc.)
- **MongoDB** storage for datasets and events
- **Rich Analysis Dashboard**
  - Average session duration (calculated from first to last event timestamp in each session)
  - Average events per user
  - Day 1 and Day 7 retention (exact calendar-day return after each user's first observed activity day)
  - Purchase conversion (distinct users with a recognized purchase event)
  - Engagement Score (0–100) with a transparent weighted formula
  - Event type & device distribution charts
  - Events over time
  - Top countries
  - Numeric stats (mean, median, min, max)
  - Full cleaning report
- **Grok Chatbot** – Ask natural language questions about any dataset
- Sample dataset included (`sample-data/sample-events.csv`)
- Modern dark UI with React + Tailwind + Recharts
- Backend runs on **port 5002**

---

## Project Structure

```
pulseiq-fullstack/
├── backend/                  # Node.js + Express API
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── utils/                # cleaning.js + analysis.js
│   ├── uploads/              # temporary CSV storage
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── frontend/                 # React + Vite + Tailwind
│   ├── src/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   └── package.json
├── sample-data/
│   └── sample-events.csv     # 100 sample events ready to upload
└── README.md
```

---

## Prerequisites

- **Node.js** 18+ 
- **MongoDB** running locally (or a MongoDB Atlas URI)
- **xAI Grok API Key** (get one at https://console.x.ai)

---

## Quick Start

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env and set:
#   MONGODB_URI=mongodb://localhost:27017/pulseiq
#   GROK_API_KEY=your_actual_key_here
#   PORT=5002

npm install
npm run dev          # or npm start
```

Backend will start at: **http://localhost:5002**

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend will start at: **http://localhost:5173**

(The Vite proxy automatically forwards `/api` requests to port 5002.)

### 3. Upload the sample data

1. Open http://localhost:5173
2. Go to **Upload CSV**
3. Select `sample-data/sample-events.csv`
4. Click **Upload & Clean Dataset**
5. Explore Analysis and Chat with Grok!

---

## Environment Variables (backend/.env)

```env
PORT=5002
MONGODB_URI=mongodb://localhost:27017/pulseiq
GROK_API_KEY=xai-xxxxxxxxxxxxxxxxxxxxxxxx
```

---

## API Endpoints

| Method | Endpoint                    | Description                  |
|--------|-----------------------------|------------------------------|
| GET    | /api/health                 | Health check                 |
| POST   | /api/datasets/upload        | Upload + clean CSV           |
| GET    | /api/datasets               | List all datasets            |
| GET    | /api/datasets/:id           | Get one dataset              |
| GET    | /api/datasets/:id/events    | Paginated events             |
| DELETE | /api/datasets/:id           | Delete dataset + events      |
| GET    | /api/analysis/:datasetId    | Full analysis + cleaning report |
| POST   | /api/chat                   | Chat with Grok (body: message, datasetId?, conversationHistory?) |

---

## Data Cleaning Pipeline

When you upload a CSV the backend automatically:

1. Normalizes column names
2. Drops rows with missing IDs
3. Validates and parses timestamps
4. Removes exact duplicates
5. Imputes numeric columns with median
6. Clamps negative values to 0
7. Imputes categorical columns with mode
8. Stores a detailed **cleaning report**

---

## Engagement metric definitions

- **Average session duration:** average elapsed time between the first and last event timestamps within each session. A session with one timestamped event contributes 0 seconds.
- **Events per user:** event count divided by distinct users with at least one event.
- **Day 1 / Day 7 retention:** percentage of users who have an event exactly one / seven UTC calendar days after their first observed activity date. Users are included in the denominator only after that day has elapsed. If no users are eligible yet, the dashboard displays “Not enough data yet.”
- **Purchase conversion:** distinct users with an event named `purchase`, `purchased`, `order_complete`, `order_completed`, `checkout_success`, or `payment_success`, divided by distinct users. Adapt the recognized names in `backend/utils/analysis.js` if your CSV uses a different purchase event label.
- **Engagement Score:** average per-user score out of 100: 40 points for event activity (up to 20 events), 30 points for sessions (up to 5), and 30 points for active days (up to 7). This is a descriptive score, not a churn prediction.

## Grok Chatbot

The chatbot receives the full dataset summary + cleaning report as context, so it can answer questions like:

- “What are the top event types?”
- “How many unique users do we have?”
- “Summarize the cleaning that was performed”
- “Which country has the most events?”
- “Any insights on purchase behavior?”

Make sure `GROK_API_KEY` is set, otherwise the chat endpoint returns a clear error message.

---

## Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Backend   | Node.js, Express, Mongoose, Multer, csv-parser |
| Database  | MongoDB                             |
| AI        | xAI Grok (OpenAI-compatible API)    |
| Frontend  | React 18, Vite, Tailwind CSS, Recharts, Lucide icons |
| Port      | **5002** (backend)                  |

---

## License

MIT – feel free to use and modify for learning or production.
