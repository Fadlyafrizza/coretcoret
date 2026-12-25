<?php

return [
    'enabled' => (bool) env('WEBRTC_ENABLED', false),

    'stun_urls' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('WEBRTC_STUN_URLS', 'stun:stun.l.google.com:19302')),
    ))),

    'turn_urls' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('WEBRTC_TURN_URLS', '')),
    ))),

    'turn_secret' => env('WEBRTC_TURN_SECRET'),

    'turn_ttl' => (int) env('WEBRTC_TURN_TTL', 3600),
];
