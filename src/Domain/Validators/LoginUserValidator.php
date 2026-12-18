<?php

namespace HootDraft\Domain\Validators;

use Egulias\EmailValidator\EmailValidator;
use Egulias\EmailValidator\Validation\RFCValidation;
use HootDraft\Domain\Entities\LoginUser;
use HootDraft\Domain\Models\HootDraftResponse;
use HootDraft\Domain\Models\ProfileUpdateRequest;
use HootDraft\Domain\Models\RegistrationRequest;
use HootDraft\Domain\Repositories\LoginUserRepository;
use HootDraft\Domain\Services\SaltService;
use HootDraft\Security\User;
use Symfony\Component\PasswordHasher\Hasher\PasswordHasherFactoryInterface;

class LoginUserValidator {
  /** How long the emailed links stay good: the Email Verification Key and the Reset Key each have their own column pair. */
  public const EMAIL_VERIFICATION_KEY_TTL_SECONDS = 172800; // 48 hours
  public const RESET_LINK_TTL_SECONDS = 3600; // 1 hour

  public function __construct(
    private LoginUserRepository $repository,
    private SaltService $saltService,
    private PasswordHasherFactoryInterface $hasherFactory,
  ) {
  }

  public function IsRegistrationUserValid(RegistrationRequest $request) {
    $errors = new ValidationErrors();

    $this->validateAllPresent([$request->password, $request->confirmPassword, $request->emailAddress, $request->name, $request->recaptcha], "One or more missing fields.", $errors);
    $this->validatePasswordsMatch($request->password, $request->confirmPassword, $errors);
    $this->validatePasswordLength($request->password, $errors);
    $this->validateNameLength($request->name, $errors);
    $this->validateEmailAddress($request->emailAddress, $errors);
    $this->validateNameUnique($request->name, $errors);
    $this->validateUniqueEmail($request->emailAddress, $errors);

    return $errors->toResponse();
  }

  public function IsInviteNewUserValid(LoginUser $user, string $message) {
    $errors = new ValidationErrors();

    $emailAddress = (string) $user->email;
    $name = (string) $user->name;

    $this->validateAllPresent([$emailAddress, $name], "One or more missing fields.", $errors);
    $this->validateNameLength($name, $errors);

    $this->validateEmailAddress($emailAddress, $errors);

    if (strlen($message) > 255) {
      $errors->add("Message too long");
    }

    $this->validateNameUnique($name, $errors);
    $this->validateUniqueEmail($emailAddress, $errors);

    return $errors->toResponse();
  }

  /** @param ?LoginUser $currentUser The signed-in user as stored in the database (hash and salt included) */
  public function IsUserProfileUpdateValid(?LoginUser $currentUser, ProfileUpdateRequest $request) {
    $errors = new ValidationErrors();

    if (empty($currentUser)) {
      $errors->add("Invalid user.");

      //Because we need to compare new & old values, we need a valid user record to proceed with validation.
      return $errors->toResponse();
    }

    //Password required to make any changes
    if (empty($request->password) || !$this->passwordMatches($currentUser, $request->password)) {
      $errors->add("Incorrect password entered.");
    }

    $this->validateEmailChange(strtolower($request->emailAddress), (string) $currentUser->email, null, $errors);

    //A new password has to be long enough and typed twice
    if (!empty($request->newPassword)) {
      $this->validatePasswordLength($request->newPassword, $errors);
      $this->validatePasswordsMatch($request->newPassword, $request->newConfirmedPassword, $errors);
    }

    //If the name has changed, ensure the new one is valid and unique
    if ($currentUser->name != $request->name) {
      $this->validateAllPresent([$request->name], "Name is required.", $errors);
      $this->validateNameLength($request->name, $errors);
      // Names compare case-insensitively, so leave this user's own row out or a change of capitalization conflicts with itself
      $this->validateNameUnique($request->name, $errors, $currentUser->id);
    }

    return $errors->toResponse();
  }

  public function IsEmailVerificationKeyValid(string $emailAddress, string $rawEmailVerificationKey) {
    $errors = new ValidationErrors();

    $emailVerificationKey = $this->saltService->UrlDecodeSalt($rawEmailVerificationKey);

    if (strlen($emailVerificationKey) != 16) {
      $errors->add("Email Verification Key invalid.");
    }

    $this->validateEmailAddress($emailAddress, $errors);

    if (!$this->repository->EmailVerificationKeyMatches($emailAddress, $emailVerificationKey, self::EMAIL_VERIFICATION_KEY_TTL_SECONDS)) {
      $errors->add("Email Verification Key invalid.");
    }

    return $errors->toResponse();
  }

  public function IsForgottenPasswordUserValid(string $emailAddress) {
    $errors = new ValidationErrors();

    $this->validateEmailExists($emailAddress, $errors);

    return $errors->toResponse();
  }

  public function IsResetKeyValid(string $emailAddress, string $rawResetKey) {
    $errors = new ValidationErrors();

    $resetKey = $this->saltService->UrlDecodeSalt($rawResetKey);

    $this->validateAllPresent([$emailAddress, $resetKey], "One or more missing fields", $errors);
    $this->validateResetKey($emailAddress, $resetKey, $errors);
    $this->validateEmailAddress($emailAddress, $errors);
    $this->validateEmailExists($emailAddress, $errors);
    $this->validateResetAllowed($emailAddress, $errors);

    return $errors->toResponse();
  }

  public function IsResetRequestValid(string $emailAddress, string $password, string $confirmPassword, string $rawResetKey) {
    $errors = new ValidationErrors();

    $resetKey = $this->saltService->UrlDecodeSalt($rawResetKey);

    $this->validateAllPresent([$emailAddress, $password, $confirmPassword, $resetKey], "One or more missing fields.", $errors);
    $this->validateResetKey($emailAddress, $resetKey, $errors);
    $this->validateEmailAddress($emailAddress, $errors);
    $this->validatePasswordsMatch($password, $confirmPassword, $errors);
    $this->validatePasswordLength($password, $errors);
    $this->validateEmailExists($emailAddress, $errors);
    $this->validateResetAllowed($emailAddress, $errors);

    return $errors->toResponse();
  }

  /**
   * The shape of the admin user update body: every field present as a scalar (roles may also be a list of strings).
   * `enabled` is required so a partial body can't silently disable the account.
   */
  public function IsAdminUserPayloadValid(array $payload) {
    $valid = array_key_exists('enabled', $payload);

    foreach (['email', 'name', 'enabled'] as $field) {
      if (isset($payload[$field]) && !is_scalar($payload[$field])) {
        $valid = false;
      }
    }

    return new HootDraftResponse($valid, $valid ? array() : array("Invalid user fields."));
  }

  /** @param ?int $currentUserId The admin making the change, so they can't lock themselves out */
  public function IsAdminUserUpdateValid(LoginUser $user, ?int $currentUserId = null) {
    $errors = new ValidationErrors();

    $loadedUser = $this->loadUserOrNull($user->id);

    if ((int) $user->id == 0 || empty($loadedUser)) {
      $errors->add("Invalid user.");

      //Because we need to compare new & old values, we need a valid user record to proceed with vaidation.
      return $errors->toResponse();
    }

    $this->validateEmailChange((string) $user->email, (string) $loadedUser->email, $user->id, $errors);
    $this->validateNameRequired((string) $user->name, "Name is missing.", $errors);
    $this->validateNameLength((string) $user->name, $errors);
    $this->validateNameUnique($user->name, $errors, $user->id);

    $roles = LoginUser::parseRoles($user->roles);
    $this->validateRoles($roles, $errors);
    $this->validateNotSelfLockout($user, $roles, $currentUserId, $errors);

    return $errors->toResponse();
  }

  /** True when the plain password matches the one stored for this user, whichever hash it is still on. */
  private function passwordMatches(LoginUser $user, string $plainPassword): bool {
    // The interface takes two arguments, but this is the MigratingPasswordHasher, which takes the salt of a legacy hash too
    return $this->hasherFactory->getPasswordHasher(User::class)
      // @phpstan-ignore arguments.count
      ->verify((string) $user->password, $plainPassword, $user->salt === '' ? null : $user->salt);
  }

  private function loadUserOrNull($id): ?LoginUser {
    try {
      return $this->repository->LoadById($id);
    } catch (\Exception $e) {
      return null;
    }
  }

  private function validateAllPresent(array $values, string $message, ValidationErrors $errors) {
    foreach ($values as $value) {
      if (empty($value)) {
        $errors->add($message);
        return;
      }
    }
  }

  private function validateResetKey($emailAddress, $resetKey, ValidationErrors $errors) {
    if (strlen($resetKey) != 16) {
      $errors->add("Reset Key invalid.");
    }

    if (!$this->repository->ResetKeyMatches($emailAddress, $resetKey, self::RESET_LINK_TTL_SECONDS)) {
      $errors->add("Reset Key invalid.");
    }
  }

  /** A changed email address has to be valid and unused */
  private function validateEmailChange(string $newEmail, string $currentEmail, ?int $excludeUserId, ValidationErrors $errors) {
    if (empty($newEmail)) {
      $errors->add("Email address is missing.");
      return;
    }

    if (!hash_equals(strtolower($currentEmail), strtolower($newEmail))) {
      $this->validateEmailAddress($newEmail, $errors);
      $this->validateUniqueEmail($newEmail, $errors, $excludeUserId);
    }
  }

  private function validateNameRequired(string $name, string $message, ValidationErrors $errors) {
    if (trim($name) === '') {
      $errors->add($message);
    }
  }

  private function validateNameUnique($name, ValidationErrors $errors, $excludeUserId = null) {
    if (!$this->repository->NameIsUnique($name, $excludeUserId)) {
      $errors->add("Name already taken.");
    }
  }

  /** Only the roles the admin screen offers (the old code stored whatever string arrived) */
  private function validateRoles(array $roles, ValidationErrors $errors) {
    if (!$this->rolesAreKnown($roles)) {
      $errors->add("Role invalid.");
    }
  }

  private function rolesAreKnown(array $roles): bool {
    if (count($roles) == 0 || count(array_filter($roles, 'is_string')) != count($roles)) {
      return false;
    }

    return count(array_diff($roles, array_keys($this->repository->GetRoles()))) == 0;
  }

  /** An admin can't take their own access away: nobody else may be left to put it back */
  private function validateNotSelfLockout(LoginUser $user, array $roles, ?int $currentUserId, ValidationErrors $errors) {
    $isSelf = $currentUserId !== null && (int) $user->id === $currentUserId;
    $losesAccess = !LoginUser::rolesIncludeAdmin($roles) || !$user->enabled;

    if ($isSelf && $losesAccess) {
      $errors->add("You can't remove your own admin role or disable your own account.");
    }
  }

  private function validatePasswordsMatch($password1, $password2, ValidationErrors $errors) {
    if (!hash_equals((string) $password1, (string) $password2)) {
      $errors->add("Password values do not match.");
    }
  }

  private function validateUniqueEmail($emailAddress, ValidationErrors $errors, $excludeUserId = null) {
    if (!$this->repository->EmailIsUnique($emailAddress, $excludeUserId)) {
      $errors->add("Email already registered.");
    }
  }

  private function validateEmailExists($emailAddress, ValidationErrors $errors) {
    if (!$this->repository->EmailExists($emailAddress)) {
      $errors->add("Email invalid.");
    }
  }

  // A Reset only works for an Enabled, Email Verified account: it must not stand in for Email Verification, or lift a Disable
  private function validateResetAllowed($emailAddress, ValidationErrors $errors) {
    if (!$this->repository->IsEnabledAndEmailVerified($emailAddress)) {
      $errors->add("Reset Key invalid.");
    }
  }

  private function validateEmailAddress($emailAddress, ValidationErrors $errors) {
    if (!(new EmailValidator())->isValid($emailAddress, new RFCValidation()) || strlen($emailAddress) > 255) {
      $errors->add("Email invalid.");
    }
  }

  private function validatePasswordLength($password, ValidationErrors $errors) {
    if (strlen($password) < 8) {
      $errors->add("Password is below minimum length.");
    }

    // bcrypt only uses the first 72 bytes; refuse longer passwords rather than silently truncating them
    if (strlen($password) > 72) {
      $errors->add("Password is above maximum length.");
    }
  }

  private function validateNameLength($name, ValidationErrors $errors) {
    if (strlen($name) > 100) {
      $errors->add("Name is above maximum length");
    }
  }
}
