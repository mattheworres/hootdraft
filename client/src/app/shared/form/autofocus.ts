import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';

/** The browser's own `autofocus` works only for the elements of the page's first load. */
@Directive({ selector: '[hdAutofocus]' })
export class Autofocus {
  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef);

    afterNextRender(() => element.nativeElement.focus());
  }
}
