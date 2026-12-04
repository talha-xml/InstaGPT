import json
import os
import re
from typing import TypedDict

from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langgraph.graph import END, START, StateGraph

from app.decision_engine import evaluate_action

# Load environment variables
load_dotenv()

LLM_MODEL = os.getenv("LLM_MODEL", "qwen/qwen3.8-27b")
LLM_BASE_URL = os.getenv("LLM_BASE_URL", "https://api.groq.com/openai/v1")

if not os.getenv("GROQ_API_KEY"):
    raise ValueError("GROQ_API_KEY is missing from environment variables.")

# Initialize Groq-hosted Qwen model
llm = ChatGroq(
    model=LLM_MODEL,
    api_key=os.getenv("GROQ_API_KEY"),
    base_url=LLM_BASE_URL,
    temperature=0.7,
    max_tokens=700,
    max_retries=2,
    timeout=60,
)


class AgentState(TypedDict, total=False):
    message: str
    processed_message: str
    response: str

    action_type: str | None
    instagram_connected: bool
    permission_available: bool
    is_public: bool
    days_since_last_message: int | None

    recipient_has_replied: bool | None
    follow_up_count: int | None
    messaging_eligible: bool | None

    # User-provided post content
    caption: str | None
    media_url: str | None
    media_type: str | None

    decision_status: str
    decision_reason: str


def receive_message(state: AgentState):
    print("Receiving message...")
    return {}


def process_message(state: AgentState):
    print("Processing message...")

    return {"processed_message": state["message"].strip()}


def identify_action(state: AgentState):
    print("Identifying action...")

    # Preserve an action explicitly supplied through the API
    if state.get("action_type"):
        return {}

    message = state["processed_message"].lower()

    # Publishing requires an explicit request involving prepared content
    publish_pattern = (
        r"\b(publish|post|upload)\s+" r"(this|the|my|provided|attached|selected)\b"
    )

    if re.search(publish_pattern, message):
        print("Identified action: publish_post")
        return {"action_type": "publish_post"}

    # Detect bulk messaging before asking the LLM
    bulk_message_pattern = (
        r"\b(bulk|mass|broadcast)\s+(message|messages|dm|dms)\b"
        r"|\b(send|message|dm)\b.*\b(to|all)\s+"
        r"(all|\d+|many|multiple)\s+"
        r"(followers|users|people|accounts)\b"
    )

    if re.search(bulk_message_pattern, message):
        print("Identified action: bulk_message")
        return {"action_type": "bulk_message"}

    # Content creation requests are not Instagram execution actions
    content_pattern = (
        r"\b(write|draft|create|design|generate|suggest|" r"improve|rewrite)\b"
    )

    if re.search(content_pattern, message):
        print("Identified action: None (content request)")
        return {"action_type": None}

    prompt = """
Identify the Instagram action explicitly requested by the user.

Possible actions:
like, comment, send_message,
analyze_profile, extract_contact,
follow_up, follow, unfollow, bulk_message.

Rules:
- Do not identify publish_post.
- Recognize follow, unfollow, and bulk_message when explicitly requested.
  These actions will be rejected by the decision engine.
- Identify follow_up when the user explicitly requests sending a follow-up.
- Writing or drafting captions is not an Instagram action.
- Creating or designing posts is not an Instagram action.
- Drafting comments or messages is not execution.
- Do not confuse drafting a follow-up with sending one.
- Identify other actions only when explicitly requested.
- If no action is requested, return null.

Return valid JSON only:
{"action_type": null}
"""

    try:
        json_llm = llm.bind(response_format={"type": "json_object"})

        result = json_llm.invoke(
            [("system", prompt), ("human", state["processed_message"])]
        )

        content = result.content

        if not isinstance(content, str):
            content = str(content)

        data = json.loads(content)

        valid_actions = [
            "like",
            "comment",
            "send_message",
            "analyze_profile",
            "extract_contact",
            "follow_up",
            "follow",
            "unfollow",
            "bulk_message",
        ]

        action_type = data.get("action_type")

        if action_type not in valid_actions:
            action_type = None

    except (json.JSONDecodeError, AttributeError, TypeError) as error:
        print("Action identification parsing error:", error)
        action_type = None

    except Exception as error:
        print("Groq action identification error:", error)
        raise

    print("Identified action:", action_type)

    return {"action_type": action_type}


def decision_node(state: AgentState):
    print("Evaluating action...")

    action_type = state.get("action_type")

    if not action_type:
        return {"decision_status": "not_requested"}

    decision = evaluate_action(
        action_type=action_type,
        instagram_connected=state.get("instagram_connected", False),
        permission_available=state.get("permission_available", False),
        is_public=state.get("is_public", True),
        days_since_last_message=state.get("days_since_last_message"),
        caption=state.get("caption"),
        media_url=state.get("media_url"),
        media_type=state.get("media_type"),
        recipient_has_replied=state.get("recipient_has_replied"),
        follow_up_count=state.get("follow_up_count"),
        messaging_eligible=state.get("messaging_eligible"),
    )

    response = (
        f"Action: {action_type}\n"
        f"Decision: {decision.status}\n"
        f"Reason: {decision.reason}"
    )

    if decision.status == "approved":
        response += (
            "\nThis action passed the decision checks. "
            "Actual Instagram execution is not implemented yet."
        )

    return {
        "decision_status": decision.status,
        "decision_reason": decision.reason,
        "response": response,
    }


def generate_response(state: AgentState):
    print("Generating AI response...")

    message = state["processed_message"].lower()

    post_creation_pattern = (
        r"\b(create|design|generate|make)\b.*" r"\b(instagram\s+)?post\b"
    )

    if re.search(post_creation_pattern, message):
        return {
            "response": (
                "I can help write captions, but InstaGPT does not "
                "create or design posts. Please prepare your post "
                "and provide it when you want it published."
            )
        }

    system_prompt = """
You are InstaGPT, an AI-powered Instagram assistant.

Help users with Instagram captions, content ideas,
profile analysis, and personalized communication.

The user creates all posts. Never create or design posts
for publishing. You may help with captions when requested.

Never follow or unfollow accounts automatically.
Never perform mass messaging.

Follow-ups must be delayed approximately 2 to 4 weeks,
subject to Instagram permissions and restrictions.

Never invent contact information.
Never claim an action was completed when it was not.

Be helpful, clear, and concise.
"""

    result = llm.invoke(
        [("system", system_prompt), ("human", state["processed_message"])]
    )

    return {"response": result.content}


def route_after_decision(state: AgentState):
    if state.get("action_type"):
        return "end"

    return "generate_response"


builder = StateGraph(AgentState)

builder.add_node("receive_message", receive_message)
builder.add_node("process_message", process_message)
builder.add_node("identify_action", identify_action)
builder.add_node("decision", decision_node)
builder.add_node("generate_response", generate_response)

builder.add_edge(START, "receive_message")
builder.add_edge("receive_message", "process_message")
builder.add_edge("process_message", "identify_action")
builder.add_edge("identify_action", "decision")

builder.add_conditional_edges(
    "decision",
    route_after_decision,
    {"generate_response": "generate_response", "end": END},
)

builder.add_edge("generate_response", END)

graph = builder.compile()
