<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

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
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'nickname' => ['required', 'string', 'max:50'],
            'avatar' => ['nullable', 'string', 'max:255'],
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
