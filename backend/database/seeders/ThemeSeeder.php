<?php

namespace Database\Seeders;

use App\Models\Theme;
use Illuminate\Database\Seeder;

class ThemeSeeder extends Seeder
{
    /**
     * @var array<int, array{title: string, category: string}>
     */
    private array $themes = [
        ['title' => 'Payung yang terbang', 'category' => 'Benda'],
        ['title' => 'Sepatu raksasa', 'category' => 'Benda'],
        ['title' => 'Cangkir kopi kesepian', 'category' => 'Benda'],
        ['title' => 'Robot pemadam kebakaran', 'category' => 'Benda'],
        ['title' => 'Balon udara berbentuk pizza', 'category' => 'Benda'],
        ['title' => 'Kucing astronot', 'category' => 'Hewan'],
        ['title' => 'Bebek memakai dasi', 'category' => 'Hewan'],
        ['title' => 'Gurita main gitar', 'category' => 'Hewan'],
        ['title' => 'Kuda poni berkacamata', 'category' => 'Hewan'],
        ['title' => 'Ular yang takut ketinggian', 'category' => 'Hewan'],
        ['title' => 'Nasi goreng bernyanyi', 'category' => 'Makanan'],
        ['title' => 'Es krim tujuh lapis', 'category' => 'Makanan'],
        ['title' => 'Bakso meteor', 'category' => 'Makanan'],
        ['title' => 'Pisang bersepeda', 'category' => 'Makanan'],
        ['title' => 'Pizza yang tersenyum', 'category' => 'Makanan'],
        ['title' => 'Piknik di bulan', 'category' => 'Aktivitas'],
        ['title' => 'Berenang di awan', 'category' => 'Aktivitas'],
        ['title' => 'Tidur di kelas', 'category' => 'Aktivitas'],
        ['title' => 'Menari di atas meja', 'category' => 'Aktivitas'],
        ['title' => 'Memancing bintang', 'category' => 'Aktivitas'],
        ['title' => 'Rumah di atas awan', 'category' => 'Tempat'],
        ['title' => 'Kota di dalam akuarium', 'category' => 'Tempat'],
        ['title' => 'Sekolah bawah laut', 'category' => 'Tempat'],
        ['title' => 'Warung di tepi pelangi', 'category' => 'Tempat'],
        ['title' => 'Hutan permen', 'category' => 'Tempat'],
    ];

    public function run(): void
    {
        foreach ($this->themes as $theme) {
            Theme::query()->updateOrCreate(
                ['title' => $theme['title']],
                ['category' => $theme['category']],
            );
        }
    }
}
