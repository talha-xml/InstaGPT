# InstaGPT – Instagram AI Agent

InstaGPT is an AI-powered Instagram assistant designed to help users manage selected Instagram activities through an intelligent mobile application.

It combines a React Native mobile app, an Express backend, and a Python-based AI service powered by LangGraph and Groq Cloud.

The system uses an AI agent to understand user requests, evaluate whether an action is permitted, and assist with Instagram-related tasks while keeping users in control of important actions.

---

## Features

- **AI Chat Assistant:** Interact with InstaGPT using natural language.
- **AI-Powered Responses:** Generate helpful responses, captions, content ideas, and communication suggestions.
- **Post Publishing:** Publish user-prepared images and videos after user review and confirmation.
- **Selective Interactions:** Evaluate individual Instagram interaction requests according to available permissions.
- **Profile Analysis:** Analyze publicly accessible Instagram profile information where permitted.
- **Contact Information Extraction:** Identify explicitly public contact details without inventing or accessing private information.
- **Personalized Messaging:** Assist with relevant, permission-compliant communication.
- **Delayed Follow-ups:** Follow-up messages must respect a 14–28-day delay after the previous message and applicable Instagram restrictions.
- **Decision Engine:** Evaluate requested actions before they can proceed.
- **Secure Authentication:** Protect user accounts and application sessions.

---

## Technology Stack

### Mobile Application

- React Native
- Expo
- JavaScript
- React Navigation
- Expo SecureStore
- Expo WebBrowser

### Backend

- Node.js
- Express.js
- PostgreSQL
- JWT Authentication
- bcryptjs
- Multer
- Cloudinary
- Playwright

### AI Agent

- Python
- FastAPI
- LangGraph
- LangChain
- Groq Cloud API
- Qwen 3.8 27B

### Instagram Integration

- Meta Instagram Graph API
- Instagram OAuth

---

## Project Structure

```text
Instagram AI Agent/
│
├── mobile/                         # React Native + Expo application
│   ├── assets/
│   ├── components/
│   ├── navigation/
│   ├── screens/
│   ├── services/
│   └── ...
│
├── backend/                        # Node.js + Express backend
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── uploads/
│   └── server.js
│
├── ai-service/                     # Python AI service
│   ├── app/
│   │   ├── main.py                 # FastAPI application
│   │   ├── graph.py                # LangGraph agent workflow
│   │   ├── decision_engine.py      # Action validation
│   │   └── ...
│   │
│   ├── requirements.txt
│   └── .env
│
├── .gitignore
└── README.md
```

---

## AI Agent Architecture

The AI service is built with **FastAPI, LangGraph, LangChain, and Groq Cloud**.

### Language Model

InstaGPT uses:

**Qwen 3.8 27B – Groq Cloud**

The model is accessed through Groq's hosted API instead of running locally through Ollama.

This removes the requirement for local model downloads and reduces the local hardware resources needed to run the AI service.

### LangGraph Workflow

LangGraph manages the agent's processing workflow.

The main workflow consists of:

1. **Receive Message:** Receive the user's request.
2. **Process Message:** Clean and prepare the input.
3. **Identify Action:** Determine whether the user requested an Instagram action.
4. **Decision Engine:** Evaluate the requested action against application rules and available permissions.
5. **Generate Response:** Generate an appropriate AI response when no Instagram action is requested.

### Decision Engine

The Decision Engine evaluates actions before execution.

It considers factors such as:

- Instagram connection status.
- Permission availability.
- Profile visibility.
- Messaging eligibility.
- Time since the previous message.
- Follow-up count.
- Required post media information.

Actions that violate the application's restrictions are rejected or kept pending.

An approved decision does not automatically mean an Instagram action has been executed. The backend must perform the action and confirm its result.

---

## Instagram Automation Rules

InstaGPT follows these restrictions:

- No automatic following or unfollowing.
- No bulk or mass messaging.
- No unrestricted scraping of Instagram users.
- Only publicly available contact information may be considered.
- No invented contact details.
- Follow-up messages must be delayed by approximately 2–4 weeks after the previous message.
- Follow-ups must respect Instagram messaging permissions and restrictions.
- Posts must be prepared by the user.
- Publishing requires user review and explicit confirmation.
- The application must never report an action as completed without confirmation from the relevant service.

---

## Application Workflow

### 1. User Authentication

Users register or log in to access the application.

### 2. Instagram Connection

Users connect their Instagram accounts through the supported Meta authentication flow.

### 3. AI Chat

Users communicate with InstaGPT through the mobile application's chat interface.

### 4. AI Processing

The chat backend uses the configured language model to respond and, for an explicit publish request with attached media, prepares a caption proposal. The existing FastAPI/LangGraph action workflow is separate from this chat path.

### 5. Post Review and Approval

Before any media is uploaded, the backend creates an account-bound draft that expires after 24 hours. The app shows the target account, media preview, and editable caption. The user must explicitly choose **Approve & Post**.

The authenticated approval endpoint verifies draft ownership, account connection, media types, expiration, and pending status. It atomically claims the draft so it cannot be approved twice. Only then does the backend upload media and call Meta's publishing API; the Instagram token remains in the backend.

### 6. Instagram Execution

The backend performs the user-approved action through the appropriate Instagram integration and records the confirmed result.

### 7. Response

The application displays the AI response or the confirmed result of the requested action.

---

## Groq Cloud Configuration

The AI service uses environment variables to configure the Groq API.

Create a `.env` file inside the `ai-service/` directory:

```env
GROQ_API_KEY=your_groq_api_key

LLM_BASE_URL=https://api.groq.com/openai/v1

LLM_MODEL=qwen/qwen3.8-27b

LLM_VISION_MODEL=qwen/qwen3.8-27b
```

**Important:**

- Replace the API key placeholder with your own Groq API key.
- Never commit `.env` to GitHub.
- Do not share your API key publicly.
- The vision model variable is configuration only; image understanding must also be implemented in the relevant AI workflow before it can be used.

---

## Installation and Setup

### Prerequisites

Install the following:

- Node.js and npm
- Python 3.10+
- PostgreSQL
- Expo Go or an Android development environment
- A Groq Cloud API key

Ollama is no longer required.

### 1. Clone the Repository

```bash
git clone <repository-url>
cd "Instagram AI Agent"
```

### 2. Mobile Application

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code using Expo Go to run the application.

### 3. Backend

```bash
cd backend
npm install
```

Configure the backend environment variables and database connection before starting the server.

Start the backend:

```bash
npm run dev
```

### 4. AI Service

Navigate to the AI service:

```bash
cd ai-service
```

Create and activate a virtual environment:

```bash
python -m venv venv
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
uvicorn app.main:app --reload --port 8000
```

The AI service will be available at:

```text
http://localhost:8000
```

FastAPI documentation:

```text
http://localhost:8000/docs
```

---

## Environment Variables

Each service should maintain its own environment configuration.

| Service    | Configuration                                                      |
| ---------- | ------------------------------------------------------------------ |
| Mobile     | API/backend base URL                                               |
| Backend    | Database URL, JWT secret, Cloudinary credentials, Meta credentials |
| AI Service | Groq API key, model ID, API base URL                               |

Never commit environment files, credentials, tokens, or secrets to version control.

---

## Important Notes

- Groq Cloud provides hosted model inference; usage is subject to its current rate limits and pricing.
- Instagram functionality depends on Meta API permissions, account eligibility, and platform restrictions.
- Playwright must not be used to bypass Instagram restrictions or automate prohibited activities.
- AI approval and actual Instagram execution are separate stages.
- The user remains in control of publishing and other sensitive actions.

---

## Development Status

InstaGPT is under active development.

Some functionality may still be under implementation, particularly Instagram API execution, permission handling, and the integration of AI decisions with backend actions.

The README describes the intended architecture and workflow; it does not imply that every listed feature is already implemented.
