import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { MatButton } from '@angular/material/button';

import { FsApi } from '@firestitch/api';
import { ItemType } from '@firestitch/filter';
import { FS_LIST_BREAKPOINT_SIZES, FsListBreakpointSize, FsListConfig } from '@firestitch/list';

import { map } from 'rxjs/operators';

import { FsListComponent } from '../../../../src/app/components/list/list.component';
import { FsListCellDirective } from '../../../../src/app/directives/cell/cell.directive';
import { FsListColumnDirective } from '../../../../src/app/directives/column/column.directive';


interface WidthPreset {
  label: string;
  width: number | null;
}

@Component({
  selector: 'responsive-columns',
  templateUrl: './responsive-columns.component.html',
  styleUrl: './responsive-columns.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    FsListComponent,
    FsListColumnDirective,
    FsListCellDirective,
    MatButton,
    CurrencyPipe,
  ],
})
export class ResponsiveColumnsComponent {

  /** The container's width in px, or null to fill the page. */
  public width = signal<number | null>(null);

  // One preset per named size, so each button lands exactly on that size's upper bound.
  public readonly presets: WidthPreset[] = [
    ...(Object.keys(FS_LIST_BREAKPOINT_SIZES) as FsListBreakpointSize[])
      .map((size) => ({
        label: `${size} (${FS_LIST_BREAKPOINT_SIZES[size]}px)`,
        width: FS_LIST_BREAKPOINT_SIZES[size],
      })),
    { label: 'Full width', width: null },
  ];

  public widthLabel = computed(() => {
    const width = this.width();

    return width === null ? 'full width' : `${width}px`;
  });

  public config: FsListConfig;

  private _fsApi = inject(FsApi);

  constructor() {
    this._init();
  }

  public setWidth(value: number): void {
    this.width.set(Number.isFinite(value) ? value : null);
  }

  private _init(): void {
    this.config = {
      status: true,
      queryParam: false,
      persist: false,
      paging: { limits: [10, 25] },
      sort: { value: 'name', direction: 'asc' },
      actions: [
        { label: 'Columns', customize: true, primary: false },
      ],
      filters: [
        { name: 'keyword', type: ItemType.Keyword, label: 'Search' },
      ],
      rowActions: [
        { label: 'Edit', menu: true, click: (row) => console.log('edit', row) },
        { label: 'Delete', menu: true, click: (row) => console.log('delete', row) },
      ],
      fetch: (query) => {
        return this._fsApi.get('dummy', query)
          .pipe(
            map((response) => ({ data: response.objects, paging: response.paging })),
          );
      },
    };
  }

}
