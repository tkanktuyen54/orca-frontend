import {
  afterNextRender,
  Directive,
  ElementRef,
  inject,
  input,
  OnDestroy,
  output,
} from '@angular/core';

@Directive({
  selector: 'dialog[hlmNativeDialog]',
  host: {
    '[attr.data-slot]': 'variant() + "-content"',
    '[attr.role]': 'variant() === "alert-dialog" ? "alertdialog" : null',
    '(cancel)': 'handleCancel($event)',
    '(pointerdown)': 'backdropPressed = $event.target === dialog',
    '(click)': 'handleBackdrop($event)',
  },
})
// Native modal stacking keeps a confirmation above its parent sheet and both out of the tab order when obscured.
export class HlmNativeDialog implements OnDestroy {
  readonly variant = input<'dialog' | 'sheet' | 'alert-dialog'>('dialog');
  protected backdropPressed = false;
  readonly dismissed = output<void>();
  protected readonly dialog = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
  private opener: HTMLElement | null = null;

  constructor() {
    afterNextRender(() => {
      if (!this.dialog.isConnected || this.dialog.open) return;
      const activeElement = this.dialog.ownerDocument.activeElement;
      this.opener = activeElement instanceof HTMLElement ? activeElement : null;
      this.dialog.showModal();
    });
  }

  ngOnDestroy(): void {
    if (!this.dialog.open) return;
    this.dialog.close?.();

    // Angular can detach a dialog before the browser restores its previous focus.
    queueMicrotask(() => {
      const document = this.dialog.ownerDocument;
      if (this.opener?.isConnected && document.activeElement === document.body) {
        this.opener.focus({ preventScroll: true });
      }
    });
  }

  protected handleCancel(event: Event): void {
    event.preventDefault();
    this.dismissed.emit();
  }

  protected handleBackdrop(event: MouseEvent): void {
    if (!this.backdropPressed || event.target !== this.dialog) return;
    const bounds = this.dialog.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    ) {
      this.dismissed.emit();
    }
  }
}
