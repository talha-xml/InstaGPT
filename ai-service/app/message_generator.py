import json
import os
from pathlib import Path

from dotenv import load_dotenv
from groq import Groq

# Load the existing backend environment file.
ENV_PATH = Path(__file__).resolve().parent.parent.parent / "backend" / ".env"
load_dotenv(dotenv_path=ENV_PATH)


def generate_personalized_message(profile_data: dict, analysis: dict) -> dict:

    api_key = os.getenv("GROQ_API_KEY")
    model_name = os.getenv("LLM_MODEL", "qwen/qwen3.8-27b")

    if not api_key:
        raise ValueError("GROQ_API_KEY is missing.")

    client = Groq(api_key=api_key)

    # Only provide relevant public profile information.
    public_data = {
        "username": profile_data.get("username"),
        "full_name": profile_data.get("full_name"),
        "bio": profile_data.get("bio"),
        "profession": analysis.get("profession"),
        "interests": analysis.get("interests", []),
        "conversation_topics": analysis.get("conversation_topics", []),
        "evidence": analysis.get("evidence", []),
        "confidence": analysis.get("confidence", "low"),
    }

    prompt = f"""
Create one natural, personalized Instagram message using this data:

{json.dumps(public_data, ensure_ascii=False)}

Requirements:
- Sound human, friendly, and conversational.
- Personalize using genuine details from the supplied data.
- Do not invent facts or pretend to know the person.
- Do not mention extracted emails or phone numbers.
- Avoid sounding like an advertisement or sales pitch.
- Avoid generic openings such as "Hope you're doing well".
- Keep it concise (maximum 50 words).
- If the profile has insufficient information, use a simple,
  respectful introduction without inventing personalization.
- Return valid JSON only.

Required format:
{{
    "message": "",
    "personalization_reason": ""
}}
"""

    response = client.chat.completions.create(
        model=model_name,
        messages=[
            {
                "role": "system",
                "content": "You write natural, respectful, personalized Instagram message drafts.",
            },
            {"role": "user", "content": prompt},
        ],
        temperature=0.7,
        max_tokens=300,
    )

    content = response.choices[0].message.content.strip()

    # Remove Markdown code fences if the model adds them.
    if content.startswith("```"):
        content = content.replace("```json", "", 1)
        content = content.replace("```", "").strip()

    try:
        result = json.loads(content)
    except json.JSONDecodeError as error:
        raise ValueError(f"Groq returned invalid JSON: {content}") from error

    required_fields = {"message", "personalization_reason"}

    if not isinstance(result, dict) or not required_fields.issubset(result):
        raise ValueError("LLM returned an incomplete message.")

    if not isinstance(result["message"], str) or not result["message"].strip():
        raise ValueError("LLM returned an empty message.")

    return result
