#!/bin/bash

API_KEY_SECRET="your_api_key_secret"
MIROTALK_URL="https://p2p.mirotalk.com/api/v1/meeting"
# MIROTALK_URL="http://localhost:3000/api/v1/meeting"

ROOM="test"
PEER_ID="participant_id" # The id returned by getMeeting.sh

# mute, stopVideo or stopScreen
BODY='{"action": "mute"}'

curl "$MIROTALK_URL/$ROOM/peer/$PEER_ID/action" \
    --header "authorization: $API_KEY_SECRET" \
    --header "Content-Type: application/json" \
    --data "$BODY" \
    --request POST
