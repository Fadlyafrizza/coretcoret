<?php

namespace App\Http\Requests;

use App\Support\PlayerBackgroundColor;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePlayerProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('background_color'))) {
            $this->merge(['background_color' => strtoupper($this->input('background_color'))]);
        }
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'background_color' => ['required', 'string', Rule::in(PlayerBackgroundColor::OPTIONS)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'background_color.required' => 'Warna profil wajib dipilih.',
            'background_color.in' => 'Pilih salah satu warna profil yang tersedia.',
        ];
    }
}
