<?php
namespace HootDraft\Domain\Services;

/**
 * A failure whose message is written for the client and goes into the response as it is. Any other exception can
 * carry SQL or file paths, so the services log it and answer with a fixed message instead.
 */
class UserFacingException extends \Exception {
}
