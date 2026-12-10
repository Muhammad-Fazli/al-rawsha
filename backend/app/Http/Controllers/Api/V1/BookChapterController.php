<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Book;
use Illuminate\Http\JsonResponse;

/** GET /api/v1/books/{book}/chapters/{number} — one published chapter in the app's chNN.json shape (D-50). */
class BookChapterController extends Controller
{
    public function __invoke(string $book, int $number): JsonResponse
    {
        $chapter = Book::query()->published()->where('slug', $book)->firstOrFail()
            ->chapters()->published()->where('number', $number)->firstOrFail();

        return response()->json(['data' => [
            'n' => $chapter->number,
            'q' => $chapter->title,
            'fa' => $chapter->title_fa,
            'answers' => $chapter->answers ?? [],
            'words' => $chapter->words ?? [],
            'quiz' => $chapter->quiz ?? [],
            'paragraphs' => $chapter->paragraphs ?? [],
        ]], options: JSON_UNESCAPED_UNICODE);
    }
}
