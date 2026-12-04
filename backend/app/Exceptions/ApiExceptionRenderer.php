<?php

namespace App\Exceptions;

use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

/** One error shape for /api/*: { message, code } (+ errors on 422) — API.md §0, G2-03. */
class ApiExceptionRenderer
{
    private const CODES = [
        401 => ['unauthenticated', 'اول وارد حسابت شو.'],
        403 => ['forbidden', 'اجازه‌ی این کار را نداری.'],
        404 => ['not_found', 'پیدا نشد.'],
        405 => ['method_not_allowed', 'این درخواست پشتیبانی نمی‌شود.'],
        429 => ['too_many_requests', 'درخواست‌ها زیاد شد؛ کمی بعد دوباره امتحان کن.'],
    ];

    public function __invoke(Throwable $e, Request $request): ?JsonResponse
    {
        if (! $request->is('api/*')) {
            return null;
        }

        if ($e instanceof ValidationException) {
            return response()->json([
                'message' => 'اطلاعات واردشده درست نیست.',
                'code' => 'validation_failed',
                'errors' => $e->errors(),
            ], 422);
        }
        if ($e instanceof AuthenticationException) {
            return $this->json(401);
        }
        if (! $e instanceof HttpExceptionInterface) {
            return null; // 500s keep Laravel's handling (debug page locally, generic message in production)
        }

        $status = $e->getStatusCode();
        $denied = $e->getPrevious();
        if ($denied instanceof AuthorizationException && is_string($denied->getCode())) {
            return $this->json($status, $denied->getCode(), $denied->getMessage(), $e->getHeaders());
        }

        $response = $this->json($status, headers: $e->getHeaders());
        if ($status === 429 && isset($e->getHeaders()['Retry-After'])) {
            $response->setData($response->getData(true) + ['retry_after' => (int) $e->getHeaders()['Retry-After']]);
        }

        return $response;
    }

    private function json(int $status, ?string $code = null, ?string $message = null, array $headers = []): JsonResponse
    {
        [$defaultCode, $defaultMessage] = self::CODES[$status] ?? ['http_error', 'درخواست انجام نشد.'];

        return response()->json(['message' => $message ?: $defaultMessage, 'code' => $code ?: $defaultCode], $status, $headers);
    }
}
