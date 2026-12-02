import { afterNextRender, Directive, ElementRef, inject, output } from '@angular/core';

@Directive({
  selector: 'dialog[appFuelDialog]',
  host: { '(cancel)': 'handleCancel($event)', '(click)': 'handleBackdrop($event)' },
})
export class FuelStationDialog {
  readonly dismissed = output<void>();
  private readonly dialog = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;

  constructor() {
    afterNextRender(() => {
      if (this.dialog.isConnected && !this.dialog.open) this.dialog.showModal();
    });
  }

  protected handleCancel(event: Event): void {
    event.preventDefault();
    this.dismissed.emit();
  }

  protected handleBackdrop(event: MouseEvent): void {
    if (event.target !== this.dialog) return;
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
