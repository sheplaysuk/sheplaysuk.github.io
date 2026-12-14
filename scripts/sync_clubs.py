import csv
import io
import json
import math
from pathlib import Path
from urllib.request import urlopen

# Google Sheets published CSV
SHEET_URL = (
    "https://docs.google.com/spreadsheets/d/e/"
    "2PACX-1vTHWwu59VbpzvUJAE-8O80p6pSYMlFDZQJ7uyNxdz7tGquVsY37Har3T3l8A-I5rJsHrssopSTQPu68"
    "/pub?gid=2137602282&single=true&output=csv"
)

# Existing JSON file location
ROOT = Path(__file__).resolve().parent.parent
OUTPUT_FILE = ROOT / "data/football/clubs.json"

REQUIRED_COLUMNS = {
    "id", "sport", "name", "league", "age_group", "tier", "validated",
    "logo", "county", "stadium", "postcode",
    "latitude", "longitude", "website", "social_link",
    "beginner_friendly", "youth_teams", "join_method"
}


def clean(value):
    """Convert empty spreadsheet cells to JSON null."""
    if value is None:
        return None

    value = value.strip()

    if value.lower() in ("", "null", "none"):
        return None

    return value


def number(value):
    """Convert coordinates into decimal numbers."""
    value = clean(value)

    if value is None:
        return None

    result = float(value)

    if not math.isfinite(result):
        raise ValueError("Invalid coordinate")

    return result


def fetch_clubs():
    print("Downloading Google Sheets data...")

    with urlopen(SHEET_URL, timeout=60) as response:
        content = response.read().decode("utf-8-sig")

    reader = csv.DictReader(io.StringIO(content))

    missing = REQUIRED_COLUMNS - set(reader.fieldnames or [])

    if missing:
        raise ValueError(f"Missing columns: {missing}")

    clubs = []
    used_ids = set()

    for row in reader:

        # Ignore completely empty rows
        if not any(clean(v) for v in row.values()):
            continue

        id_value = float(row["id"])
        
        if not id_value.is_integer() or id_value < 1:
            raise ValueError(f"Invalid club ID: {row['id']}")
        
        club_id = int(id_value)

        if club_id in used_ids:
            raise ValueError(f"Duplicate club ID: {club_id}")

        used_ids.add(club_id)

        if not clean(row["name"]):
            raise ValueError(f"Missing club name: {club_id}")

        latitude = number(row["latitude"])
        longitude = number(row["longitude"])

        if latitude is not None and not -90 <= latitude <= 90:
            raise ValueError(f"Invalid latitude: {club_id}")

        if longitude is not None and not -180 <= longitude <= 180:
            raise ValueError(f"Invalid longitude: {club_id}")

        # Tier is a positive whole number, or null when unknown.
        tier = number(row["tier"])
        if tier is not None and (not tier.is_integer() or tier < 1):
            raise ValueError(f"Invalid tier: {club_id}")

        # Only an explicit Yes approves a club for display.
        # Keep every record in JSON to preserve the deletion safeguard.
        validated = "Yes" if (clean(row["validated"]) or "").lower() == "yes" else "No"

        club = {
            "id": club_id,
            "sport": clean(row["sport"]),
            "name": clean(row["name"]),
            "league": clean(row["league"]),
            "tier": int(tier) if tier is not None else None,
            "validated": validated,
            "age_group": clean(row["age_group"]),

            "branding": {
                "logo": clean(row["logo"])
            },

            "location": {
                "county": clean(row["county"]),
                "stadium": clean(row["stadium"]),
                "postcode": clean(row["postcode"]),
                "latitude": latitude,
                "longitude": longitude
            },

            "contact": {
                "website": clean(row["website"]),
                "social_link": clean(row["social_link"])
            },

            "attributes": {
                "beginner_friendly": clean(row["beginner_friendly"]),
                "youth_teams": clean(row["youth_teams"]),
                "join_method": clean(row["join_method"])
            }
        }

        clubs.append(club)

    if not clubs:
        raise ValueError("No clubs found. Existing JSON preserved.")

    return clubs


def main():
    clubs = fetch_clubs()

        # Protect against accidental mass deletion
    if OUTPUT_FILE.exists():
        existing_clubs = json.loads(
            OUTPUT_FILE.read_text(encoding="utf-8")
        )

        existing_ids = {club["id"] for club in existing_clubs}
        new_ids = {club["id"] for club in clubs}
        removed_ids = existing_ids - new_ids

        if existing_ids:
            removal_percentage = len(removed_ids) / len(existing_ids)

            if removal_percentage > 0.10:
                raise ValueError(
                    f"Safety check failed: "
                    f"{len(removed_ids)} existing clubs would be removed "
                    f"({removal_percentage:.1%}). "
                    f"Existing database preserved."
                )

    # Write to a temporary file first
    temporary_file = OUTPUT_FILE.with_suffix(".tmp")

    temporary_file.write_text(
        json.dumps(clubs, indent=4, ensure_ascii=False) + "\n",
        encoding="utf-8"
    )

    # Replace existing JSON only after successful conversion
    temporary_file.replace(OUTPUT_FILE)

    print(f"Successfully generated {len(clubs)} club records.")


if __name__ == "__main__":
    main()
