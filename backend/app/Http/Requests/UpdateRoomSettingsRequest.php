<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateRoomSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'allow_call_during_drawing' => ['required', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'allow_call_during_drawing.required' => 'Pengaturan kamera & mic saat menggambar wajib diisi.',
            'allow_call_during_drawing.boolean' => 'Pengaturan kamera & mic saat menggambar tidak valid.',
        ];
    }
}
