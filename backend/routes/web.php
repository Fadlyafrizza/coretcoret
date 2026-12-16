<?php

use Illuminate\Support\Facades\Route;

Route::get('/', fn () => response()->json([
    'name' => 'CoretYuk API',
    'status' => 'ok',
]));
