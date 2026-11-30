<?php

namespace App\Poc\Workflow;

use RuntimeException;

/** The trigger data breaks a business rule. The caller is at fault (HTTP 422). */
class InvalidTriggerException extends RuntimeException {}
