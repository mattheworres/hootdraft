<?php
namespace HootDraft\Domain\Repositories;

/** No Draft has the ID. The API answers 404, where any other failure to load a Draft is a 500. */
class DraftNotFoundException extends \Exception {
}
