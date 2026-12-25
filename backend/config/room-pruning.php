<?php

return [
    'finished_retention_days' => (int) env('ROOM_PRUNE_FINISHED_RETENTION_DAYS', 7),
    'waiting_inactivity_hours' => (int) env('ROOM_PRUNE_WAITING_INACTIVITY_HOURS', 24),
];
