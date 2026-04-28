import requests

# Try unpkg
base_url = "https://unpkg.com/healthicons@1.0.0/public/icons/svg/outline"
candidates = [
    "people/exercise.svg",
    "people/running.svg",
    "people/walking.svg",
    "people/weightlifting.svg"
]

for c in candidates:
    url = f"{base_url}/{c}"
    try:
        response = requests.head(url)
        if response.status_code == 200:
            print(f"FOUND: {c}")
        elif response.status_code == 302:
            print(f"FOUND (Redirect): {c}")
        else:
            print(f"Missing: {c} ({response.status_code})")
    except Exception as e:
        print(f"Error {c}: {e}")
