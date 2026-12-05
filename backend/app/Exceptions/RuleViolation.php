<?php

namespace App\Exceptions;

use InvalidArgumentException;

/**
 * A panel request that breaks a business rule (a proposal that changes nothing, granting an inactive plan).
 * The message is written for the panel user (Persian) and is safe to show as is.
 */
class RuleViolation extends InvalidArgumentException {}
