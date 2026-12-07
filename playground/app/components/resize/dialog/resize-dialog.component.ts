import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';

import { MatDialogContent } from '@angular/material/dialog';

import { FsDialogComponent, FsDialogTitleComponent } from '@firestitch/dialog';
import { FsListConfig } from '@firestitch/list';

import { FsListComponent } from '../../../../../src/app/components/list/list.component';
import { FsListCellDirective } from '../../../../../src/app/directives/cell/cell.directive';
import { FsListColumnDirective } from '../../../../../src/app/directives/column/column.directive';
import { fetchResizeRows, ResizeRow } from '../resize-rows';


@Component({
  templateUrl: './resize-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    FsDialogComponent,
    FsDialogTitleComponent,
    MatDialogContent,
    FsListComponent,
    FsListColumnDirective,
    FsListCellDirective,
    CurrencyPipe,
  ],
})
export class ResizeDialogComponent {

  // No name: in a dialog the list is known by its column names, whatever page is under it
  public config: FsListConfig<ResizeRow> = {
    resize: true,
    persist: false,
    paging: { limit: 8 },
    fetch: (query) => fetchResizeRows(query),
  };

}
