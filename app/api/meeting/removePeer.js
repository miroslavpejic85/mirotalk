'use strict';

async function removePeer() {
    try {
        // Use dynamic import with await
        const { default: fetch } = await import('node-fetch');

        const API_KEY_SECRET = 'your_api_key_secret';
        const MIROTALK_URL = 'https://p2p.mirotalk.com/api/v1/meeting';
        // const MIROTALK_URL = 'http://localhost:3000/api/v1/meeting';

        const ROOM = 'test';
        const PEER_ID = 'participant_id'; // The id returned by getMeeting.js

        const response = await fetch(`${MIROTALK_URL}/${ROOM}/peer/${PEER_ID}`, {
            method: 'DELETE',
            headers: {
                authorization: API_KEY_SECRET,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                message: 'Class is over', // Optional: reason shown to the participant
            }),
        });
        const data = await response.json();
        if (data.error) {
            console.log('Error:', data.error);
        } else {
            console.log('result:', JSON.stringify(data, null, 2));
        }
    } catch (error) {
        console.error('Error fetching data:', error);
    }
}

removePeer();
