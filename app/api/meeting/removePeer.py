# pip3 install requests
import requests

API_KEY_SECRET = "your_api_key_secret"
MIROTALK_URL = "https://p2p.mirotalk.com/api/v1/meeting"
# MIROTALK_URL = "http://localhost:3000/api/v1/meeting"

ROOM = "test"
PEER_ID = "participant_id"  # The id returned by getMeeting.py

headers = {
    "authorization": API_KEY_SECRET,
    "Content-Type": "application/json",
}

data = {
    "message": "Class is over",  # Optional: reason shown to the participant
}

response = requests.delete(
    f"{MIROTALK_URL}/{ROOM}/peer/{PEER_ID}",
    headers=headers,
    json=data,
)

print("Status code:", response.status_code)
print("result:", response.json())
