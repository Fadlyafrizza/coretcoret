<?php

namespace App\Http\Requests;

use App\Support\PlayerBackgroundColor;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class JoinRoomRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('nickname'))) {
            $this->merge(['nickname' => trim($this->input('nickname'))]);
        }

        if (is_string($this->input('avatar'))) {
            $this->merge(['avatar' => trim($this->input('avatar'))]);
        }

        if (is_string($this->input('background_color'))) {
            $this->merge(['background_color' => strtoupper($this->input('background_color'))]);
        }
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'nickname' => ['required', 'string', 'max:50'],
            'avatar' => ['nullable', 'string', 'max:255'],
            'background_color' => ['sometimes', 'string', Rule::in(PlayerBackgroundColor::OPTIONS)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'nickname.required' => 'Nickname wajib diisi.',
            'nickname.string' => 'Nickname harus berupa teks.',
            'nickname.max' => 'Nickname maksimal 50 karakter.',
            'avatar.string' => 'Avatar harus berupa teks.',
            'avatar.max' => 'Avatar maksimal 255 karakter.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'nickname' => 'nickname',
            'avatar' => 'avatar',
        ];
    }
}
