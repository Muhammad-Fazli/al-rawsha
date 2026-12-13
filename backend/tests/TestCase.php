<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Http;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Hermetic suite: any HTTP call that a test has not faked fails instead of reaching the network.
        Http::preventStrayRequests();
    }
}
