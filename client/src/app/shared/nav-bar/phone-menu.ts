import { inject, linkedSignal } from '@angular/core';
import { CurrentUrl } from '../current-url';

/**
 * The phone-width menu of a navigation bar. Each route change closes it (W-36 in docs/flow-inventory.md). Call it
 * in an injection context.
 */
export function phoneMenu() {
  const collapsed = linkedSignal({ source: inject(CurrentUrl).url, computation: () => true });

  return {
    collapsed: collapsed.asReadonly(),
    toggle: (): void => collapsed.update((value) => !value),
    /** For a link to the route that shows, which changes nothing */
    close: (): void => collapsed.set(true),
  };
}
