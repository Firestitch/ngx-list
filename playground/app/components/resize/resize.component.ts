import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';

import { FsListConfig } from '@firestitch/list';
import { FsStore } from '@firestitch/store';

import { map } from 'rxjs/operators';

import { FsListComponent } from '../../../../src/app/components/list/list.component';
import { FsListBreakpointDirective } from '../../../../src/app/directives/breakpoint/breakpoint.directive';
import { FsListCellDirective } from '../../../../src/app/directives/cell/cell.directive';
import { FsListColumnDirective } from '../../../../src/app/directives/column/column.directive';
import { FsListFooterDirective } from '../../../../src/app/directives/footer/footer.directive';
import { FsListGroupFooterDirective } from '../../../../src/app/directives/group-footer/group-footer.directive';
import { FsListGroupHeaderDirective } from '../../../../src/app/directives/group-header/group-header.directive';

import { ResizeDialogComponent } from './dialog/resize-dialog.component';
import { fetchResizeRows, RESIZE_ROWS, ResizeRow } from './resize-rows';


@Component({
  selector: 'app-resize',
  templateUrl: './resize.component.html',
  styleUrl: './resize.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    FsListComponent,
    FsListColumnDirective,
    FsListCellDirective,
    FsListFooterDirective,
    FsListGroupHeaderDirective,
    FsListGroupFooterDirective,
    FsListBreakpointDirective,
    MatButton,
    CurrencyPipe,
  ],
})
export class ResizeComponent {

  public readonly total = RESIZE_ROWS.reduce((sum, row) => sum + row.amount, 0);
  public saved = signal<string>('');

  // As Omni has it: nothing else persists, and the widths save anyway
  public config: FsListConfig<ResizeRow> = {
    resize: true,
    persist: false,
    queryParam: false,
    status: true,
    paging: { limit: 3 },
    selection: { selectAll: true },
    actions: [
      { label: 'Columns', customize: true, primary: false },
    ],
    rowActions: [
      { label: 'Edit', menu: true, click: (row) => console.log('edit', row) },
      { label: 'Delete', menu: true, click: (row) => console.log('delete', row) },
    ],
    fetch: (query) => fetchResizeRows(query),
  };

  // Named, so its widths are its own though it sits on the same page
  public groupedConfig: FsListConfig<ResizeRow> = {
    resize: { name: 'resize-grouped' },
    persist: false,
    queryParam: false,
    paging: false,
    group: {
      groupBy: (row) => ({ company: row.company }),
      compareBy: (group) => group.company,
      footer: () => true,
    },
    // Two of the four companies, four rows each: the first turns into the group's footer
    fetch: () => fetchResizeRows({ limit: 16 })
      .pipe(
        map(({ data }) => ({
          data: data.filter((row) => row.company === data[0].company || row.company === data[1].company),
        })),
      ),
  };

  private _dialog = inject(MatDialog);
  private _store = inject(FsStore);

  public sum(rows: ResizeRow[]): number {
    return rows.reduce((total, row) => total + row.amount, 0);
  }

  public openDialog(): void {
    this._dialog.open(ResizeDialogComponent, { width: '960px' });
  }

  public showSaved(): void {
    this.saved.set(JSON.stringify(this._store.get('fs-list-widths') || {}, null, 2));
  }

}
