<?php

$API_KEY_SECRET = "your_api_key_secret";
$MIROTALK_URL = "https://p2p.mirotalk.com/api/v1/meeting";
// $MIROTALK_URL = "http://localhost:3000/api/v1/meeting";

$ROOM = "test";
$PEER_ID = "participant_id"; // The id returned by getMeeting.php

// Optional: reason shown to the participant
$data = json_encode([
    'message' => 'Class is over',
]);

$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, "$MIROTALK_URL/$ROOM/peer/$PEER_ID");
curl_setopt($ch, CURLOPT_RETURNTRANSFER, 1);
curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'DELETE');
curl_setopt($ch, CURLOPT_POSTFIELDS, $data);

$headers = [
    'authorization:' . $API_KEY_SECRET,
    'Content-Type: application/json'
];

curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
$response = curl_exec($ch);
$httpcode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

curl_close($ch);

echo "Status code: $httpcode \n";
echo "result: ";
print_r(json_decode($response));
echo "\n";
