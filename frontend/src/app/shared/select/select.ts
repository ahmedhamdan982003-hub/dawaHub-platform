import { Component, computed, ElementRef, inject, input, model, signal } from '@angular/core';

export interface SelectOption<T> {
  value: T;
  label: string;
}

let nextId = 0;

/**
 * A styled dropdown that replaces the native `<select>`, so the open list
 * matches the design. Supports mouse, keyboard (arrows, Home/End, Enter,
 * Escape, Tab) and right-to-left layouts.
 */
@Component({
  selector: 'app-select',
  templateUrl: './select.html',
  styleUrl: './select.scss',
  host: {
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class Select<T> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly options = input.required<SelectOption<T>[]>();
  readonly value = model<T>();
  readonly ariaLabel = input('');

  protected readonly listId = `app-select-${nextId++}`;
  protected readonly open = signal(false);
  /** The option highlighted by the mouse or keyboard while the list is open. */
  protected readonly activeIndex = signal(0);

  protected readonly selectedIndex = computed(() =>
    this.options().findIndex((option) => option.value === this.value()),
  );
  protected readonly selectedLabel = computed(
    () => this.options()[this.selectedIndex()]?.label ?? '',
  );

  protected optionId(index: number): string {
    return `${this.listId}-option-${index}`;
  }

  protected toggle(): void {
    if (this.open()) {
      this.close();
    } else {
      this.openList();
    }
  }

  protected choose(index: number): void {
    const option = this.options()[index];
    if (option) {
      this.value.set(option.value);
    }
    this.close();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const last = this.options().length - 1;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!this.open()) {
          this.openList();
          return;
        }
        const step = event.key === 'ArrowDown' ? 1 : -1;
        this.moveTo(Math.min(Math.max(this.activeIndex() + step, 0), last));
        return;
      }
      case 'Home':
      case 'End':
        if (this.open()) {
          event.preventDefault();
          this.moveTo(event.key === 'Home' ? 0 : last);
        }
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (this.open()) {
          this.choose(this.activeIndex());
        } else {
          this.openList();
        }
        return;
      case 'Escape':
        if (this.open()) {
          event.preventDefault();
          this.close();
        }
        return;
      case 'Tab':
        this.close();
        return;
    }
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }

  private openList(): void {
    this.activeIndex.set(Math.max(this.selectedIndex(), 0));
    this.open.set(true);
    // Wait for the list to render, then make sure the highlighted option is visible.
    setTimeout(() => this.scrollActiveIntoView());
  }

  private close(): void {
    this.open.set(false);
  }

  private moveTo(index: number): void {
    this.activeIndex.set(index);
    this.scrollActiveIntoView();
  }

  private scrollActiveIntoView(): void {
    this.host.nativeElement
      .querySelector(`#${this.optionId(this.activeIndex())}`)
      ?.scrollIntoView({ block: 'nearest' });
  }
}
