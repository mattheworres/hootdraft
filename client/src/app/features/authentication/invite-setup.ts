import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormSubmitter } from '../../shared/form/form-submitter';
import { ResetKeyChecking } from './reset-key-checking';
import { SetPasswordForm } from './set-password-form';
import { SetPasswordScreen } from './set-password-screen';

@Component({
  selector: 'hd-invite-setup',
  imports: [RouterLink, ResetKeyChecking, SetPasswordForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [FormSubmitter],
  templateUrl: './invite-setup.html',
})
export default class InviteSetup extends SetPasswordScreen {
  protected readonly refusedTitle = 'Unable to Set Password';
}
