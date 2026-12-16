<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SubmitDrawingRequest extends FormRequest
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
            'image' => [
                'required',
                'file',
                'image',
                'mimes:jpg,jpeg,png',
                'extensions:jpg,jpeg,png',
                'dimensions:max_width=4096,max_height=4096',
                'max:1024',
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'image.required' => 'Gambar wajib dikirim.',
            'image.file' => 'Gambar harus berupa file yang valid.',
            'image.image' => 'File harus berupa gambar.',
            'image.mimes' => 'Format gambar harus PNG atau JPG.',
            'image.extensions' => 'Ekstensi gambar harus PNG atau JPG.',
            'image.dimensions' => 'Dimensi gambar maksimal 4096 x 4096 piksel.',
            'image.max' => 'Ukuran gambar maksimal 1 MB.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'image' => 'gambar',
        ];
    }
}
