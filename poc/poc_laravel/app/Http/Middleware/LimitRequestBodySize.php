<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Rejects bodies larger than poc.max_body_bytes with HTTP 413.
 *
 * The Content-Length header is checked first, so an honest oversized request is
 * refused before the body is read. The real body length is checked as well,
 * because the header can be missing (chunked transfer) or wrong. In production
 * the reverse proxy should enforce the same limit (nginx: client_max_body_size).
 */
class LimitRequestBodySize
{
    public function handle(Request $request, Closure $next): Response
    {
        $limit = (int) config('poc.max_body_bytes');
        $declared = $request->headers->get('Content-Length');

        if (($declared !== null && ctype_digit($declared) && (int) $declared > $limit)
            || strlen($request->getContent()) > $limit) {
            return new JsonResponse(['message' => 'Request body too large.'], Response::HTTP_REQUEST_ENTITY_TOO_LARGE);
        }

        return $next($request);
    }
}
