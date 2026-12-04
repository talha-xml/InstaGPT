from app.instagram_scraper import scrape_instagram_profile

username = input("Enter Instagram username: ").strip()

result = scrape_instagram_profile(username)

print("\nScraping Result:")

if result["success"]:
    print("\nUsername:", result["username"])
    print("Full Name:", result["full_name"])
    print("Bio:", result["bio"])
    print("Emails:", result["email"])
    print("Phone Numbers:", result["phone"])

    print("\nWebsite Links:")

    for link in result["website_links"]:
        print(f"Title: {link['title'] or 'No title'}")
        print(f"URL: {link['url']}")
        print("-" * 40)

    print("Private:", result["is_private"])
    print("Verified:", result["is_verified"])

else:
    print(result["error"])
