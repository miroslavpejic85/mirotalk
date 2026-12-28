#!/bin/bash

API_KEY_SECRET="your_api_key_secret"
MIROTALK_URL="https://p2p.mirotalk.com/api/v1/meeting"
# MIROTALK_URL="http://localhost:3000/api/v1/meeting"

ROOM="test"

# Optional: reason shown to the participants
BODY='{"message": "The session time has expired"}'

curl "$MIROTALK_URL/$ROOM" \
    --header "authorization: $API_KEY_SECRET" \
    --header "Content-Type: application/json" \
    --data "$BODY" \
    --request DELETE
