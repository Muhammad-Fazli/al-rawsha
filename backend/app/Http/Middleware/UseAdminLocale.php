<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Shows the admin panel in Persian (right-to-left) without changing the API's locale. */
class UseAdminLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        app()->setLocale(config('admin.locale'));

        return $next($request);
    }
}
