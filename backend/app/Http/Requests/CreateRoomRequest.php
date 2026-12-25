<?php

namespace App\Http\Requests;

use App\Support\PlayerBackgroundColor;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CreateRoomRequest extends FormRequest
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
            'max_players' => ['sometimes', 'integer', 'min:2', 'max:8'],
            'draw_time' => ['sometimes', 'integer', 'min:30', 'max:1000'],
            'judge_time' => ['sometimes', 'integer', 'min:1', 'max:255'],
            'total_rounds' => ['sometimes', 'integer', 'min:1', 'max:255'],
            'allow_call_during_drawing' => ['sometimes', 'boolean'],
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
            'max_players.integer' => 'Jumlah pemain harus berupa bilangan bulat.',
            'max_players.min' => 'Minimal 2 pemain.',
            'max_players.max' => 'Maksimal 8 pemain.',
            'draw_time.integer' => 'Waktu menggambar harus berupa bilangan bulat.',
            'draw_time.min' => 'Waktu menggambar minimal 30 detik.',
            'draw_time.max' => 'Waktu menggambar maksimal 3600 detik / 1 jam.',
            'judge_time.integer' => 'Waktu penilaian harus berupa bilangan bulat.',
            'judge_time.min' => 'Waktu penilaian minimal 1 detik.',
            'judge_time.max' => 'Waktu penilaian maksimal 255 detik.',
            'total_rounds.integer' => 'Jumlah ronde harus berupa bilangan bulat.',
            'total_rounds.min' => 'Jumlah ronde minimal 1.',
            'total_rounds.max' => 'Jumlah ronde maksimal 255.',
            'allow_call_during_drawing.boolean' => 'Pengaturan kamera & mic saat menggambar tidak valid.',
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
            'max_players' => 'jumlah pemain',
            'draw_time' => 'waktu menggambar',
            'judge_time' => 'waktu penilaian',
            'total_rounds' => 'jumlah ronde',
        ];
    }
}
