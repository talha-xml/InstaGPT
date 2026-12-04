import re
import instaloader
import phonenumbers


def extract_contact_details(bio: str) -> dict:
    emails = re.findall(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", bio)

    phone_candidates = re.findall(r"(?<!\w)(?:\+?\d[\d\s().-]{5,}\d)(?!\w)", bio)

    valid_phones = []

    for candidate in phone_candidates:
        try:
            parsed_number = phonenumbers.parse(candidate, "PK")

            if phonenumbers.is_valid_number(parsed_number):
                formatted_number = phonenumbers.format_number(
                    parsed_number, phonenumbers.PhoneNumberFormat.E164
                )

                if formatted_number not in valid_phones:
                    valid_phones.append(formatted_number)

        except phonenumbers.NumberParseException:
            continue

    # Extract URLs written directly in the bio.
    website_pattern = (
        r"(?i)(?<![\w@])(?:https?://|www\.)[^\s<>]+"
        r"|(?<![\w@])(?:[a-z0-9-]+\.)+[a-z]{2,}(?:/[^\s<>]*)?"
    )

    website_links = re.findall(website_pattern, bio)

    website_links = list(dict.fromkeys(url.rstrip(".,!?;:)") for url in website_links))

    return {
        "emails": list(set(emails)),
        "phone_numbers": valid_phones,
        "website_links": website_links,
    }


def get_optional_property(profile, property_name, default=None):
    try:
        return getattr(profile, property_name)
    except Exception:
        return default


def get_instagram_bio_links(loader, username: str) -> list:
    try:
        page_data = loader.context.get_page_data(f"{username}/")

        def find_links(data):
            links = []

            if isinstance(data, dict):
                if isinstance(data.get("bio_links"), list):
                    links.extend(data["bio_links"])

                for value in data.values():
                    links.extend(find_links(value))

            elif isinstance(data, list):
                for item in data:
                    links.extend(find_links(item))

            return links

        raw_links = find_links(page_data)

        website_links = []

        for link in raw_links:
            if isinstance(link, dict) and link.get("url"):
                url = link["url"]

                if not any(item["url"] == url for item in website_links):
                    website_links.append({"title": link.get("title", ""), "url": url})

        return website_links

    except Exception:
        return []


def scrape_instagram_profile(username: str) -> dict:
    username = username.strip().lstrip("@")

    loader = instaloader.Instaloader(
        quiet=True,
        download_pictures=False,
        download_videos=False,
        download_video_thumbnails=False,
        save_metadata=False,
    )

    try:
        profile = instaloader.Profile.from_username(loader.context, username)

        bio = profile.biography or ""
        contacts = extract_contact_details(bio)

        # Retrieve multiple links from Instagram's profile data.
        website_links = get_instagram_bio_links(loader, username)

        # Add URLs written directly in the bio.
        for url in contacts["website_links"]:
            if not any(link["url"] == url for link in website_links):
                website_links.append({"title": "", "url": url})

        # Include the legacy external URL if available.
        external_url = get_optional_property(profile, "external_url")

        if external_url and not any(
            link["url"] == external_url for link in website_links
        ):
            website_links.append({"title": "", "url": external_url})

        return {
            "success": True,
            "username": profile.username,
            "full_name": get_optional_property(profile, "full_name"),
            "bio": bio,
            "email": contacts["emails"],
            "phone": contacts["phone_numbers"],
            "website_links": website_links,
            "external_url": external_url,
            "is_private": get_optional_property(profile, "is_private"),
            "is_verified": get_optional_property(profile, "is_verified"),
            "is_business_account": get_optional_property(
                profile, "is_business_account"
            ),
        }

    except Exception as error:
        return {"success": False, "username": username, "error": str(error)}
