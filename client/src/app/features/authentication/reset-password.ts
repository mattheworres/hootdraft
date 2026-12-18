import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormSubmitter } from '../../shared/form/form-submitter';
import { ResetKeyChecking } from './reset-key-checking';
import { SetPasswordForm } from './set-password-form';
import { SetPasswordScreen } from './set-password-screen';

@Component({
  selector: 'hd-reset-password',
  imports: [RouterLink, ResetKeyChecking, SetPasswordForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [FormSubmitter],
  templateUrl: './reset-password.html',
})
export default class ResetPassword extends SetPasswordScreen {
  protected readonly refusedTitle = 'Unable to Reset Password';
}
