# InstaGPT — AI-Powered Instagram Management Agent

InstaGPT is a commercial SaaS platform that lets users connect their Instagram Professional accounts and run a human-like AI agent to manage content publishing, intelligent engagement, follower analysis, and personalized outreach.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Mobile App (`frontend/`)** | React Native, Expo, React Navigation, Expo SecureStore, Expo WebBrowser |
| **Backend API (`backend/`)** | Node.js, Express 5, PostgreSQL (`pg`), JWT, bcryptjs, Multer, Cloudinary, Playwright |
| **AI Agent (`ai-service/`)** | Python, FastAPI, LangGraph, Ollama (Qwen / Llama) |
| **Instagram Integration** | Official Meta Instagram Graph API & Meta OAuth (encrypted token storage) |

---

## Project Structure

```text
Instagram AI Agent/
├── frontend/             # React Native + Expo mobile app
│   └── src/
│       ├── screens/      # Login, Register, Dashboard, ConnectInstagram
│       └── services/     # API client & secure JWT storage
├── backend/              # Node.js + Express REST API & scheduler
│   └── src/
│       ├── config/       # PostgreSQL pool & agent table initialization
│       ├── middleware/   # JWT auth middleware
│       ├── repositories/ # Users, Instagram accounts, OAuth state, Agent memory
│       ├── routes/       # /api/auth, /api/instagram/oauth, /api/agent
│       ├── services/     # Meta OAuth, Instagram API, AI bridge, Cloudinary, Scheduler
│       └── utils/        # AES token encryption
├── ai-service/           # Python + FastAPI + LangGraph AI service
│   └── app/
│       ├── main.py       # FastAPI server
│       └── graph.py      # LangGraph workflow with local Qwen/Llama via Ollama
└── README.md
```

---

## Core Workflow

1. **User Authentication**:
   - Users register or log in via `/api/auth/register` and `/api/auth/login`.
   - The mobile app stores the JWT securely and uses it for all protected requests.

2. **Instagram Account Connection**:
   - From the **Connect Instagram** screen, the user initiates Meta OAuth (`/api/instagram/oauth/start`).
   - Meta redirects to `/api/instagram/oauth/callback`, where the backend verifies the token, discovers linked Instagram Professional accounts, encrypts the access token, and stores it in PostgreSQL.
   - Users can **Disconnect** (`/api/instagram/disconnect`) or **Reconnect** at any time.

3. **AI Agent Control & Scheduling**:
   - On the **Dashboard**, users can **Activate**, **Pause**, or **Resume** their agent (`/api/agent/start`, `/api/agent/pause`, `/api/agent/resume`).
   - A background scheduler (`agentScheduler.js`) checks every 60 seconds for due scheduled posts and active agents (respecting human-like breaks and daily limits).

4. **Content Publishing & AI Reasoning**:
   - Users upload their own prepared media (`/api/media/upload` → Cloudinary) and schedule posts (`/api/agent/posts/schedule`).
   - Caption/hashtag generation, relevance evaluation, and personalized messaging are handled via `aiService.js` (bridging to `ai-service/` FastAPI + LangGraph + Ollama).

---

## Getting Started

### 1. Backend (`backend/`)
```bash
cd backend
npm install
npm start
```
Runs on `http://localhost:5000` (configure PostgreSQL, Meta OAuth, Cloudinary, and `JWT_SECRET` in `backend/.env`).

### 2. AI Service (`ai-service/`)
```bash
cd ai-service
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Requires [Ollama](https://ollama.com/) running locally with Qwen/Llama pulled.

### 3. Mobile App (`frontend/`)
```bash
cd frontend
npm install
npx expo start
```
