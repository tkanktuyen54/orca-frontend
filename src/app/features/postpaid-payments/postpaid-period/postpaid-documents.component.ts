import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { HlmButtonImports } from '../../../components/button';
import { PostpaidApi } from '../postpaid-api.service';
import { postpaidError } from '../postpaid-errors';
import { downloadBlob, fileNameFrom } from '../postpaid-format';
import { PostpaidShellComponent } from '../postpaid-shell/postpaid-shell.component';
import { POSTPAID_ICONS, PostpaidDocument } from '../postpaid.model';

/**
 * Thẻ chứng từ 250px (1711:18212). Tải qua `PostpaidApi.documentContent` để có header actor (K12).
 * FE-4 đặt `removable` để hiện nút "Bỏ file …" và nhận output `remove`; component không tự xoá file.
 */
@Component({
  selector: 'app-postpaid-documents',
  imports: [HlmButtonImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul
      class="doc-list"
      [attr.aria-labelledby]="labelledBy()"
      [attr.aria-label]="labelledBy() ? null : label()"
    >
      @for (document of documents(); track document.id) {
        <li class="doc-card">
          <span class="file-icon" aria-hidden="true">
            <img class="file-body" [src]="icons.filePage" alt="" />
            <img class="file-fold" [src]="icons.fileFold" alt="" />
            <span class="file-format" [attr.data-ext]="extension(document)">{{
              extension(document)
            }}</span>
          </span>
          <span class="file-name" [title]="document.fileName">{{ document.fileName }}</span>
          <button
            hlmBtn
            variant="ghost"
            size="icon-xs"
            type="button"
            class="doc-action"
            [attr.aria-label]="'Tải xuống ' + document.fileName"
            [disabled]="downloading().has(document.id)"
            (click)="download(document)"
          >
            <img [src]="icons.download" alt="" width="16" height="16" />
          </button>
          @if (removable()) {
            <button
              hlmBtn
              variant="ghost"
              size="icon-xs"
              type="button"
              class="doc-action"
              [attr.aria-label]="removeButtonLabel() + ' ' + document.fileName"
              [disabled]="disabled()"
              (click)="remove.emit(document)"
            >
              <img [src]="icons.cancel" alt="" width="16" height="16" />
            </button>
          }
        </li>
      }
    </ul>
    @if (error() && !shell) {
      <p class="doc-error" role="alert">{{ error() }}</p>
    }
  `,
  styleUrls: ['../postpaid-ui.scss'],
  styles: `
    :host {
      display: block;
    }

    .doc-list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .doc-card {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 250px;
      max-width: 100%;
      padding: 8px;
      border: 1px solid var(--pp-border);
      border-radius: 4px;
      background: #f1f3f4;
    }

    .file-icon {
      position: relative;
      flex: none;
      width: 32px;
      height: 32px;
      overflow: clip;
    }

    .file-body {
      position: absolute;
      top: -0.8px;
      left: 1.4px;
    }

    .file-fold {
      position: absolute;
      top: 1px;
      right: 4px;
    }

    .file-format {
      position: absolute;
      bottom: 4px;
      left: 0;
      padding: 2px 3px;
      border: 0.8px solid rgb(0 0 0 / 8%);
      border-bottom: 0;
      border-radius: 3px;
      background: #df1e43;
      box-shadow: inset 0 3.2px 3.2px rgb(255 255 255 / 8%);
      color: #fff;
      font-size: 8px;
      font-weight: 600;
      line-height: 9.6px;
      letter-spacing: 0.16px;
      text-transform: uppercase;

      &[data-ext='XML'] {
        background: #3b7ad9;
      }

      &[data-ext='JPG'],
      &[data-ext='JPEG'],
      &[data-ext='PNG'] {
        background: #2c8150;
      }
    }

    .file-name {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      color: #3f3f46;
      font-size: 12px;
      font-weight: 500;
      line-height: 1.4;
      letter-spacing: -0.24px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .doc-action[hlmBtn] {
      width: 20px;
      height: 20px;
      border-radius: 4px;
    }

    .doc-error {
      margin: 8px 0 0;
      color: var(--pp-danger-text);
      font-size: 13px;
    }
  `,
})
export class PostpaidDocumentListComponent {
  readonly documents = input.required<readonly PostpaidDocument[]>();
  /** Hiện nút "Bỏ file {tên}" phát `remove`; mặc định `false` (thẻ kỳ chỉ cho tải). */
  readonly removable = input(false);
  readonly removeButtonLabel = input('Bỏ file');
  /** Khoá nút bỏ file, ví dụ khi modal đang lưu. */
  readonly disabled = input(false);
  readonly labelledBy = input<string | null>(null);
  readonly label = input('Chứng từ');
  readonly remove = output<PostpaidDocument>();

  private readonly api = inject(PostpaidApi);
  protected readonly shell = inject(PostpaidShellComponent, { optional: true });
  protected readonly icons = POSTPAID_ICONS;
  protected readonly downloading = signal<ReadonlySet<number>>(new Set());
  protected readonly error = signal('');

  protected extension(document: PostpaidDocument): string {
    const dot = document.fileName.lastIndexOf('.');
    return dot < 0 ? 'FILE' : document.fileName.slice(dot + 1).toUpperCase();
  }

  protected download(document: PostpaidDocument): void {
    if (this.downloading().has(document.id)) return;
    this.toggle(document.id, true);
    this.error.set('');
    this.api.documentContent(document.id).subscribe({
      next: (response) => {
        this.toggle(document.id, false);
        if (response.body) downloadBlob(response.body, fileNameFrom(response, document.fileName));
      },
      error: async (error: unknown) => {
        const message = await postpaidError(error);
        this.toggle(document.id, false);
        if (this.shell) this.shell.notify(message, 'error');
        else this.error.set(message);
      },
    });
  }

  private toggle(id: number, busy: boolean): void {
    this.downloading.update((current) => {
      const next = new Set(current);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  }
}
