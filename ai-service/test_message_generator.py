
from app.profile_analyzer import analyze_profile
from app.message_generator import generate_personalized_message


sample_profile = {
    "username": "ahmed_dev",
    "full_name": "Ahmed",
    "bio": "Full Stack Developer | MERN Stack | Building SaaS Products",
    "email": ["ahmed@example.com"],
    "phone": [],
    "website_links": [
        {
            "title": "Portfolio",
            "url": "https://example.com"
        }
    ]
}


try:
    # First, analyze the profile.
    analysis = analyze_profile(sample_profile)

    print("\nPROFILE ANALYSIS")
    print("-" * 40)
    print(analysis)

    # Then generate a personalized message.
    message = generate_personalized_message(
        sample_profile,
        analysis
    )

    print("\nPERSONALIZED MESSAGE")
    print("-" * 40)
    print("Message:", message["message"])
    print("Reason:", message["personalization_reason"])

except Exception as error:
    print("Generation failed:", error)

