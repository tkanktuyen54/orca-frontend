import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { catchError, concatMap, EMPTY, Subject, tap } from 'rxjs';
import { HlmButtonImports } from '../../../components/button';
import { PostpaidApi } from '../postpaid-api.service';
import { postpaidError, postpaidMessage } from '../postpaid-errors';
import { PostpaidDocument, PostpaidLookups, POSTPAID_ICONS } from '../postpaid.model';
import { PostpaidDocumentListComponent } from '../postpaid-period/postpaid-documents.component';

const maxDocuments = 20;

interface UploadJob {
  id: number;
  file: File;
  error?: string;
}

@Component({
  selector: 'app-postpaid-closing-upload',
  imports: [HlmButtonImports, PostpaidDocumentListComponent],
  templateUrl: './postpaid-closing-upload.component.html',
  styleUrls: ['../postpaid-ui.scss', './postpaid-closing-upload.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostpaidClosingUploadComponent implements OnInit {
  readonly initialDocuments = input.required<readonly PostpaidDocument[]>();
  readonly limits = input.required<PostpaidLookups['upload']>();
  readonly disabled = input(false);
  readonly changed = output<void>();

  private readonly api = inject(PostpaidApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly queue = new Subject<UploadJob>();
  private readonly temporary = new Set<number>();
  private readonly deleting = new Set<number>();
  private nextId = 0;

  protected readonly icons = POSTPAID_ICONS;
  protected readonly documents = signal<readonly PostpaidDocument[]>([]);
  protected readonly jobs = signal<readonly UploadJob[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly accept = computed(() =>
    this.limits()
      .allowedExtensions.map((extension) => '.' + extension)
      .join(','),
  );
  protected readonly hint = computed(() => {
    const { allowedExtensions, maxFileSizeBytes } = this.limits();
    const formats = ['pdf', 'xml', 'jpg', 'png'].filter(
      (extension) =>
        allowedExtensions.includes(extension) ||
        (extension === 'jpg' && allowedExtensions.includes('jpeg')),
    );
    const extensions = formats.map((extension) => extension.toUpperCase()).join(', ');
    return extensions + '. Tối đa ' + maxFileSizeBytes / (1024 * 1024) + ' MB';
  });

  readonly blocksSave = computed(() => this.jobs().length > 0);
  readonly documentIds = computed(() => this.documents().map((document) => document.id));
  readonly dirty = computed(() => {
    const ids = this.documentIds();
    const original = this.initialDocuments();
    return (
      this.jobs().length > 0 ||
      ids.length !== original.length ||
      original.some((document) => !ids.includes(document.id))
    );
  });

  ngOnInit(): void {
    this.documents.set(this.initialDocuments());
    // Let uploads already sent return their IDs after the dialog closes so they can be cleaned up.
    // Upload cleans old temporary files in the same transaction as the insert.
    // Serialize this dialog's requests because concurrent cleanup can deadlock on MySQL.
    this.queue.pipe(concatMap((job) => this.upload(job))).subscribe();
    this.destroyRef.onDestroy(() => {
      this.queue.complete();
      for (const id of this.temporary) this.deleteTemporary(id);
    });
  }

  commit(documentIds: readonly number[]): void {
    for (const id of documentIds) this.temporary.delete(id);
  }

  removeDocument(id: number): void {
    this.documents.update((documents) => documents.filter((document) => document.id !== id));
    this.deleteTemporary(id);
  }

  protected selectFiles(input: HTMLInputElement): void {
    if (input.files) this.addFiles(input.files);
    input.value = '';
  }

  protected dropFiles(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer?.files) this.addFiles(event.dataTransfer.files);
  }

  protected remove(document: PostpaidDocument): void {
    this.removeDocument(document.id);
    this.changed.emit();
  }

  protected removeFailedJob(id: number): void {
    this.finishJob(id);
    this.changed.emit();
  }

  private addFiles(files: FileList): void {
    if (this.disabled()) return;
    this.error.set(null);
    this.changed.emit();
    const { allowedExtensions, maxFileSizeBytes } = this.limits();
    for (const file of Array.from(files)) {
      if (this.documents().length + this.jobs().length >= maxDocuments) {
        this.error.set(postpaidMessage('Postpaid.TooManyDocuments'));
        break;
      }
      const extension = file.name.includes('.') ? file.name.split('.').at(-1)?.toLowerCase() : '';
      const error = !file.size
        ? 'Postpaid.FileRequired'
        : !extension || !allowedExtensions.includes(extension)
          ? 'Postpaid.FileTypeNotAllowed'
          : file.size > maxFileSizeBytes
            ? 'Postpaid.FileTooLarge'
            : null;
      if (error) {
        this.error.set(postpaidMessage(error));
        continue;
      }
      const job: UploadJob = { id: ++this.nextId, file };
      this.jobs.update((jobs) => [...jobs, job]);
      this.queue.next(job);
    }
  }

  private upload(job: UploadJob) {
    if (this.destroyRef.destroyed) return EMPTY;
    return this.api.uploadDocument(job.file).pipe(
      tap((document) => {
        this.temporary.add(document.id);
        if (this.destroyRef.destroyed) {
          this.deleteTemporary(document.id);
          return;
        }
        this.finishJob(job.id);
        this.documents.update((documents) => [...documents, document]);
      }),
      catchError((error: unknown) => {
        void postpaidError(error).then((message) => {
          if (this.destroyRef.destroyed) return;
          this.jobs.update((jobs) =>
            jobs.map((item) => (item.id === job.id ? { ...item, error: message } : item)),
          );
        });
        return EMPTY;
      }),
    );
  }

  private finishJob(id: number): void {
    this.jobs.update((jobs) => jobs.filter((job) => job.id !== id));
  }

  private deleteTemporary(id: number): void {
    if (!this.temporary.has(id) || this.deleting.has(id)) return;
    this.deleting.add(id);
    this.api.deleteDocument(id).subscribe({
      next: () => {
        this.deleting.delete(id);
        this.temporary.delete(id);
      },
      error: (error: unknown) => {
        this.deleting.delete(id);
        if (error instanceof HttpErrorResponse && error.status === 404) {
          this.temporary.delete(id);
        } else if (!this.destroyRef.destroyed) {
          void postpaidError(error).then((message) => {
            if (!this.destroyRef.destroyed) this.error.set(message);
          });
        }
      },
    });
  }
}
