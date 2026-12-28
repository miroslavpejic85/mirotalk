# pip3 install requests
import requests

API_KEY_SECRET = "your_api_key_secret"
MIROTALK_URL = "https://p2p.mirotalk.com/api/v1/meeting"
# MIROTALK_URL = "http://localhost:3000/api/v1/meeting"

ROOM = "test"

headers = {
    "authorization": API_KEY_SECRET,
    "Content-Type": "application/json",
}

response = requests.get(
    f"{MIROTALK_URL}/{ROOM}",
    headers=headers,
)

print("Status code:", response.status_code)
print("result:", response.json())
