import type { ConfirmOptions } from '../shared/modal/confirm-prompt';

// The confirm prompts of the Commissioner's actions on a Draft, for the Commissioner Toolbox and Commish Actions

export const START_DRAFT_CONFIRM: ConfirmOptions = {
  title: 'Start draft?',
  message:
    "Cool, ready to start your draft? Just make sure all managers have been added and your league's details are correct - you can't change them once your draft has been started. Are you ready to get this show on the road?",
  iconClass: 'fa-play',
  confirmButtonText: "Yep! Let's do this!",
};

export const RESET_DRAFT_CONFIRM: ConfirmOptions = {
  title: 'Reset draft?',
  message:
    "Uh oh, something wrong? No problem, we can reset your draft. Fair warning though - any and all picks or trades you've made will be deleted forever. Are you sure?",
  iconClass: 'fa-exclamation-triangle',
  confirmButtonText: 'Yes, reset my draft',
};

export const DELETE_DRAFT_CONFIRM: ConfirmOptions = {
  title: 'Delete the draft?',
  message: 'Are you sure you want to delete the draft? This action cannot be undone.',
  iconClass: 'fa-trash',
  confirmButtonText: 'Yes, Delete the draft',
};
