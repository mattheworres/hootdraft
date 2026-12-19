import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import type { Commissioner } from '../../domain/user';
import { highlightParts } from './highlight';
import { HomeStore } from './home.store';

const SEARCH_DELAY_MS = 250;
// The keys of uib-typeahead: Shift+Tab leaves the box without a choice
const selects = (event: KeyboardEvent) =>
  event.key === 'Enter' || (event.key === 'Tab' && !event.shiftKey);
const NO_MATCHES = { query: '', commissioners: [] as Commissioner[] };

/** A search box that suggests Commissioners. The one that the viewer chooses becomes a label, which removes the filter. */
@Component({
  selector: 'hd-commissioner-filter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form autocomplete="off" class="commissioner-filter" (submit)="$event.preventDefault()">
      @if (store.commissioner(); as commissioner) {
        <div class="selected-commish-display">
          Commish:
          <span
            class="label label-primary label-commish"
            data-testid="commissioner-filter-label"
            role="button"
            tabindex="0"
            (click)="store.chooseCommissioner(null)"
            (keydown.enter)="store.chooseCommissioner(null)"
          >
            {{ commissioner.name }}&nbsp;<i class="fa fa-times"></i>
          </span>
        </div>
      } @else {
        <input
          #box
          name="nameSearch"
          class="form-control"
          maxlength="255"
          placeholder="Search Commissioners..."
          [value]="text()"
          (input)="typed(box.value)"
          (keydown)="pressed($event)"
          (blur)="close()"
        />
        @if (suggestions().length > 0) {
          <ul class="dropdown-menu" role="listbox" (mousedown)="$event.preventDefault()">
            @for (suggestion of suggestions(); track suggestion.commissioner.id) {
              <li
                class="uib-typeahead-match"
                [class.active]="$index === highlighted()"
                [attr.aria-selected]="$index === highlighted()"
                role="option"
                (mouseenter)="highlighted.set($index)"
              >
                <a
                  href=""
                  tabindex="-1"
                  [title]="suggestion.commissioner.name"
                  (click)="choose($event, suggestion.commissioner)"
                >
                  @for (part of suggestion.parts; track $index) {
                    @if (part.matched) {
                      <strong>{{ part.text }}</strong>
                    } @else {
                      <ng-container>{{ part.text }}</ng-container>
                    }
                  }
                </a>
              </li>
            }
          </ul>
        }
      }
    </form>
  `,
})
export class CommissionerFilter {
  protected readonly store = inject(HomeStore);

  protected readonly text = signal('');
  private readonly matches = signal(NO_MATCHES);
  protected readonly suggestions = computed(() => {
    const { query, commissioners } = this.matches();

    return commissioners.map((commissioner) => ({
      commissioner,
      parts: highlightParts(commissioner.name, query),
    }));
  });
  protected readonly highlighted = signal(0);

  private timer: ReturnType<typeof setTimeout> | undefined;
  // An answer that is not for the latest text is out of date
  private latestSearch = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected typed(text: string): void {
    this.text.set(text);
    clearTimeout(this.timer);
    this.latestSearch += 1;

    if (text === '') {
      this.close();

      return;
    }

    this.timer = setTimeout(() => void this.search(text), SEARCH_DELAY_MS);
  }

  private async search(text: string): Promise<void> {
    const search = this.latestSearch;
    const found = await this.store.findCommissioners(text);

    if (search === this.latestSearch) {
      this.matches.set({ query: text, commissioners: found });
      this.highlighted.set(0);
    }
  }

  protected pressed(event: KeyboardEvent): void {
    const count = this.suggestions().length;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      this.highlighted.update((index) => (index + step + count) % Math.max(count, 1));
    } else if (selects(event) && count > 0) {
      event.preventDefault();
      this.select(this.suggestions()[this.highlighted()].commissioner);
    } else if (event.key === 'Escape') {
      this.close();
    }
  }

  protected close(): void {
    this.matches.set(NO_MATCHES);
  }

  protected choose(event: Event, commissioner: Commissioner): void {
    event.preventDefault();
    this.select(commissioner);
  }

  private select(commissioner: Commissioner): void {
    clearTimeout(this.timer);
    this.latestSearch += 1;
    this.text.set('');
    this.close();
    this.store.chooseCommissioner(commissioner);
  }
}
