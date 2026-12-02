export type FuelGroupField = 'status' | 'representative' | '';

export interface FuelRequestSelection {
  permitted: boolean;
  checked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  busy: boolean;
  ids: ReadonlySet<number>;
}

export function groupFuelRows<T>(
  rows: T[],
  groupBy?: (row: T) => string,
): { row: T; heading: string | null }[] {
  if (!groupBy) return rows.map((row) => ({ row, heading: null }));

  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const group = groupBy(row);
    const members = groups.get(group);
    if (members) members.push(row);
    else groups.set(group, [row]);
  }
  return [...groups].flatMap(([heading, members]) =>
    members.map((row, index) => ({ row, heading: index === 0 ? heading : null })),
  );
}
