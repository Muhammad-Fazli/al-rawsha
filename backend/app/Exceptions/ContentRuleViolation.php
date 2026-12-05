<?php

namespace App\Exceptions;

use InvalidArgumentException;

/**
 * A content-workflow request that breaks a rule (e.g. a proposal that changes nothing).
 * The message is written for the panel user (Persian) and is safe to show as is.
 */
class ContentRuleViolation extends InvalidArgumentException {}
