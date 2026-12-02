import { HttpErrorResponse } from '@angular/common/http';
import { fuelError, fuelMessage } from '../fuel-station-errors';

export type EditorField =
  | 'name'
  | 'address'
  | 'representative'
  | 'note'
  | 'image'
  | 'sensor'
  | 'barem'
  | 'capacity'
  | 'currentVolume'
  | 'threshold'
  | 'average'
  | 'leadTime'
  | 'minimumStock';

export type EditorErrors = Partial<Record<EditorField, string[]>>;

interface Issue {
  code?: string;
  message?: string;
  metadata?: Record<string, string | number>;
}

interface Envelope {
  errorCode?: string;
  message?: string;
  fieldErrors?: Record<string, Issue[]>;
}

const fieldSuffixes: Record<EditorField, string[]> = {
  name: ['name'],
  address: ['fulladdress', 'addressline1', 'address', 'location'],
  representative: ['representativeemployeeid', 'representativeid', 'representative'],
  note: ['note'],
  image: ['imagefileid', 'imagefile', 'image'],
  sensor: ['sensor', 'sensorvendor', 'sensorexternalid', 'externalsensorkey'],
  barem: ['baremfile', 'baremfileid', 'fileattachmentid', 'filedocumentid', 'barem'],
  capacity: ['capacityliters', 'totalcapacityliters'],
  currentVolume: ['currentvolumeliters', 'currentheightcm'],
  threshold: ['minimumpumpthreshold', 'minimumpumpthresholdliters', 'heightcm'],
  average: ['averagedailydispensingliters'],
  leadTime: ['supplierleadtimedays'],
  minimumStock: ['minimumstockliters'],
};

function editorField(path: string): EditorField | undefined {
  const parts = path.toLowerCase().match(/[a-z]+/g) ?? [];
  // Scan leaf to root to support nested issues such as tanks[0].minimumPumpThreshold.liters.
  for (const part of parts.reverse()) {
    const field = (Object.keys(fieldSuffixes) as EditorField[]).find((key) =>
      fieldSuffixes[key].includes(part),
    );
    if (field) return field;
  }
  return undefined;
}

export async function editorError(
  error: unknown,
  fallbackField?: EditorField,
): Promise<{ fields: EditorErrors; summary: string }> {
  const fields: EditorErrors = {};
  const envelope: Envelope | undefined =
    error instanceof HttpErrorResponse &&
    error.error &&
    typeof error.error === 'object' &&
    !(error.error instanceof Blob)
      ? error.error
      : undefined;
  const unmapped: string[] = [];

  for (const [path, issues] of Object.entries(envelope?.fieldErrors ?? {})) {
    const field = editorField(path) ?? fallbackField;
    for (const issue of issues) {
      const message = fuelMessage(
        issue.code ?? envelope?.errorCode,
        issue.message || envelope?.message,
        issue.metadata,
      );
      const messages = field ? (fields[field] ??= []) : unmapped;
      if (!messages.includes(message)) messages.push(message);
    }
  }

  if (Object.keys(fields).length || unmapped.length) {
    return { fields, summary: unmapped.join('\n') };
  }

  const code = envelope?.errorCode?.split('.').at(-1);
  const sensorField =
    code && ['SensorAlreadyLinked', 'SensorNotOnline', 'SensorReadingRequired'].includes(code)
      ? 'sensor'
      : undefined;
  const field = fallbackField ?? sensorField;
  const summary = await fuelError(error);
  return field ? { fields: { [field]: [summary] }, summary: '' } : { fields, summary };
}
