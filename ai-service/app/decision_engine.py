from dataclasses import dataclass


@dataclass
class Decision:
    status: str
    reason: str


def evaluate_action(
    action_type: str,
    instagram_connected: bool = False,
    permission_available: bool = False,
    is_public: bool = True,
    days_since_last_message: int | None = None,
    caption: str | None = None,
    media_url: str | None = None,
    media_type: str | None = None,
    recipient_has_replied: bool | None = None,
    follow_up_count: int | None = None,
    messaging_eligible: bool | None = None,
) -> Decision:

    prohibited_actions = ["follow", "unfollow", "bulk_message"]

    if action_type in prohibited_actions:
        return Decision(
            status="rejected", reason="This action is prohibited by InstaGPT."
        )

    allowed_actions = [
        "publish_post",
        "like",
        "comment",
        "send_message",
        "analyze_profile",
        "extract_contact",
        "follow_up",
    ]

    if action_type == "publish_post":
        if not caption or not caption.strip():
            return Decision(
                status="rejected", reason="A caption is required to publish a post."
            )

        if not media_url or not media_url.strip():
            return Decision(
                status="rejected",
                reason="An image or video is required to publish a post.",
            )

        if media_type not in ["image", "video"]:
            return Decision(
                status="rejected", reason="Media type must be image or video."
            )

    if action_type not in allowed_actions:
        return Decision(
            status="rejected", reason="This action is not supported by InstaGPT."
        )

    if action_type in ["analyze_profile", "extract_contact"] and not is_public:
        return Decision(
            status="rejected", reason="The profile is not publicly accessible."
        )

    if action_type == "follow_up":

        if days_since_last_message is None:
            return Decision(
                status="pending", reason="Previous message date is required."
            )

        if not 14 <= days_since_last_message <= 28:
            return Decision(
                status="rejected",
                reason="Follow-ups must be scheduled 2–4 weeks later.",
            )

        if recipient_has_replied is None:
            return Decision(
                status="pending", reason="Recipient response status is required."
            )

        if recipient_has_replied:
            return Decision(
                status="rejected", reason="The recipient has already replied."
            )

        if follow_up_count is None:
            return Decision(
                status="pending", reason="Previous follow-up count is required."
            )

        if follow_up_count >= 1:
            return Decision(
                status="rejected", reason="Only one follow-up is allowed per recipient."
            )

        if messaging_eligible is None:
            return Decision(
                status="pending", reason="Messaging eligibility must be verified."
            )

        if not messaging_eligible:
            return Decision(
                status="pending",
                reason="The recipient is not currently eligible for messaging.",
            )

    if not instagram_connected:
        return Decision(status="pending", reason="Instagram account is not connected.")

    if not permission_available:
        return Decision(
            status="pending", reason="Required Instagram permission is unavailable."
        )

    return Decision(
        status="approved", reason="Action passed InstaGPT's decision rules."
    )
