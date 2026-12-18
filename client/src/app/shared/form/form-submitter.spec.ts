import { TestBed } from '@angular/core/testing';
import { WorkingModalService } from '../modal/working-modal';
import { ToastStore } from '../toast/toast.store';
import { FormSubmitter } from './form-submitter';

function setUp() {
  const working = { open: vi.fn(), close: vi.fn() };
  TestBed.configureTestingModule({
    providers: [FormSubmitter, { provide: WorkingModalService, useValue: working }],
  });

  return {
    submitter: TestBed.inject(FormSubmitter),
    toasts: TestBed.inject(ToastStore),
    working,
  };
}

describe('FormSubmitter', () => {
  it('blocks the form, shows the working modal, and clears the toasts while the request runs', async () => {
    const { submitter, toasts, working } = setUp();
    toasts.info('Old news');
    let finish: (value: string) => void = () => undefined;

    const running = submitter.run(() => new Promise<string>((resolve) => (finish = resolve)));

    expect(submitter.inProgress()).toBe(true);
    expect(working.open).toHaveBeenCalledOnce();
    expect(toasts.toasts()).toEqual([]);

    finish('answer');

    expect(await running).toBe('answer');
    expect(submitter.inProgress()).toBe(false);
    expect(working.close).toHaveBeenCalledOnce();
  });

  it('unblocks the form and closes the modal when the request throws', async () => {
    const { submitter, working } = setUp();

    await expect(submitter.run(() => Promise.reject(new Error('defect')))).rejects.toThrow(
      'defect',
    );

    expect(submitter.inProgress()).toBe(false);
    expect(working.close).toHaveBeenCalledOnce();
  });
});
