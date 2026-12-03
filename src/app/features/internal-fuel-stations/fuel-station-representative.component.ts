import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { initials, Representative } from './fuel-station.model';

@Component({
  selector: 'app-fuel-station-representative',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'flex min-w-0 flex-1 items-center',
    '[class.gap-2.5]': "variant() === 'option'",
    '[class.gap-2]': "variant() === 'value'",
  },
  template: `
    @let person = representative();
    @if (person.avatarUrl) {
      <img
        [src]="person.avatarUrl"
        alt=""
        class="shrink-0 rounded-full object-cover"
        [class]="avatarSize()"
      />
    } @else {
      <span
        aria-hidden="true"
        class="bg-primary text-primary-foreground grid shrink-0 place-items-center rounded-full text-xs leading-[1.4] font-bold tracking-[-0.02em]"
        [class]="avatarSize()"
        >{{ initials(person.fullName) }}</span
      >
    }
    @if (variant() === 'option') {
      <span class="sr-only">{{ accessibleName() }}</span>
      <span aria-hidden="true" class="flex min-w-0 flex-1 flex-col gap-0.5">
        <span class="truncate text-sm leading-[1.4] tracking-[-0.02em]">{{ person.fullName }}</span>
        <span
          class="text-muted-foreground flex min-w-0 items-center gap-1 text-xs leading-[1.4] font-medium tracking-[-0.02em]"
        >
          <span class="shrink-0">{{ person.employeeCode }}</span>
          @if (person.positionTitle) {
            <span
              aria-hidden="true"
              class="bg-muted-foreground size-1 shrink-0 rounded-full"
            ></span>
            <span class="truncate">{{ person.positionTitle }}</span>
          }
        </span>
      </span>
    } @else {
      <span class="truncate">{{ person.employeeCode + ' - ' + person.fullName }}</span>
    }
  `,
})
export class FuelStationRepresentativeComponent {
  readonly representative = input.required<Representative>();
  readonly variant = input<'option' | 'value'>('option');

  protected readonly initials = initials;
  protected readonly accessibleName = computed(() => {
    const { fullName, employeeCode, positionTitle } = this.representative();
    return [fullName, employeeCode, positionTitle].filter(Boolean).join(', ');
  });
  protected readonly avatarSize = computed(() =>
    this.variant() === 'option' ? 'size-8' : 'size-[22px]',
  );
}
