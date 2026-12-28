#!/bin/bash

API_KEY_SECRET="your_api_key_secret"
MIROTALK_URL="https://p2p.mirotalk.com/api/v1/meeting"
# MIROTALK_URL="http://localhost:3000/api/v1/meeting"

ROOM="test"

curl "$MIROTALK_URL/$ROOM" \
    --header "authorization: $API_KEY_SECRET" \
    --header "Content-Type: application/json" \
    --request GET
