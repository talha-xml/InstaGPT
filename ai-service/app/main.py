from fastapi import FastAPI
from pydantic import BaseModel

from app.graph import graph

app = FastAPI(
    title="InstaGPT AI Service",
    description="AI Agent service for InstaGPT",
    version="1.0.0",
)


class MessageRequest(BaseModel):
    message: str

    # Instagram action settings
    action_type: str | None = None
    instagram_connected: bool = False
    permission_available: bool = False
    is_public: bool = True
    days_since_last_message: int | None = None

    # Follow-up safety settings
    recipient_has_replied: bool | None = None
    follow_up_count: int | None = None
    messaging_eligible: bool | None = None

    # User-provided post content
    caption: str | None = None
    media_url: str | None = None
    media_type: str | None = None


@app.get("/")
def home():
    return {"message": "InstaGPT AI Service is running!", "status": "success"}


@app.get("/health")
def health():
    return {"service": "AI Service", "status": "healthy"}


@app.post("/agent/test")
def test_agent(request: MessageRequest):

    result = graph.invoke(
        {
            "message": request.message,
            "processed_message": "",
            "response": "",
            "action_type": request.action_type,
            "instagram_connected": request.instagram_connected,
            "permission_available": request.permission_available,
            "is_public": request.is_public,
            "days_since_last_message": request.days_since_last_message,
            "recipient_has_replied": request.recipient_has_replied,
            "follow_up_count": request.follow_up_count,
            "messaging_eligible": request.messaging_eligible,
            "caption": request.caption,
            "media_url": request.media_url,
            "media_type": request.media_type,
        }
    )

    response_data = {
        "input": request.message,
        "response": result["response"],
        "status": result.get("decision_status", "success"),
    }

    if result.get("action_type"):
        response_data["decision"] = {
            "action": result["action_type"],
            "status": result["decision_status"],
            "reason": result.get("decision_reason", ""),
        }

    return response_data


@app.post("/agent/chat")
def chat_agent(request: MessageRequest):
    result = graph.invoke(
        {
            "message": request.message,
            "processed_message": "",
            "response": "",
            "action_type": request.action_type,
            "instagram_connected": request.instagram_connected,
            "permission_available": request.permission_available,
            "is_public": request.is_public,
            "caption": request.caption,
            "media_url": request.media_url,
            "media_type": request.media_type,
        }
    )

    action = "prepare_post" if result.get("action_type") == "publish_post" else "chat"
    return {
        "reply": result.get("response", ""),
        "action": action,
        "caption": result.get("caption") or request.caption or "",
        "decision_status": result.get("decision_status", "success"),
    }
