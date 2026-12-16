import { Directive, ElementRef, inject, signal } from '@angular/core';

/**
 * A Bootstrap 3 dropdown without the Bootstrap JavaScript: the element that holds the toggle and the `.dropdown-menu`
 * gets the `open` class. A click outside it or Escape closes it.
 */
@Directive({
  selector: '[hdDropdown]',
  exportAs: 'hdDropdown',
  host: {
    '[class.open]': 'isOpen()',
    '(document:click)': 'closeOnOutsideClick($event)',
    '(document:keydown.escape)': 'close()',
  },
})
export class Dropdown {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly isOpen = signal(false);

  toggle(): void {
    this.isOpen.update((open) => !open);
  }

  close(): void {
    this.isOpen.set(false);
  }

  protected closeOnOutsideClick(event: MouseEvent): void {
    if (!this.element.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }
}

/** The link or button that opens and closes its `hdDropdown`. */
@Directive({
  selector: '[hdDropdownToggle]',
  host: {
    '[attr.aria-expanded]': 'dropdown.isOpen()',
    'aria-haspopup': 'true',
    '(click)': 'toggle($event)',
  },
})
export class DropdownToggle {
  protected readonly dropdown = inject(Dropdown);

  protected toggle(event: Event): void {
    event.preventDefault();
    this.dropdown.toggle();
  }
}

/** A link in the menu: following it closes the menu. */
@Directive({
  selector: '[hdDropdownItem]',
  host: { '(click)': 'dropdown.close()' },
})
export class DropdownItem {
  protected readonly dropdown = inject(Dropdown);
}
