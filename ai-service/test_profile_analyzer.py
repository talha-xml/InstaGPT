
from app.profile_analyzer import analyze_profile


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
    result = analyze_profile(sample_profile)

    print("\nPROFILE ANALYSIS")
    print("-" * 40)
    print(result)

except Exception as error:
    print("Analysis failed:", error)
