import { ChangeDetectionStrategy, Component, ViewEncapsulation, input } from '@angular/core';

import { FsListTableStyle } from './fs-list-table-style';


/**
 * A table in fs-list's look: `<table fsListTable>` for the line style, `fsListTable="card"`
 * or `fsListTable="basic"` for the others. fs-list draws its own table with it, and any
 * other table that should look like a list's uses it too, so the look is written once,
 * here, and reaches the page from whichever @firestitch/list the app runs. It sits in its
 * own entry point so @firestitch/filter, which @firestitch/list imports, can use it
 * without importing @firestitch/list back.
 */
@Component({
  selector: 'table[fsListTable]',
  standalone: true,
  template: '<ng-content></ng-content>',
  styleUrl: './fs-list-table.component.scss',
  // The rules style the rows and cells projected into the table, which belong to the
  // template that wrote them, so they can't be scoped to this component
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'fs-list-table',
    '[class.style-line]': 'style() === \'line\'',
    '[class.style-card]': 'style() === \'card\'',
    '[class.style-basic]': 'style() === \'basic\'',
  },
})
export class FsListTableComponent {

  /** The rows' style; a bare `fsListTable`, or a list with none set, is the line style */
  public style = input<FsListTableStyle, FsListTableStyle | '' | null | undefined>('line', {
    alias: 'fsListTable',
    transform: (style) => style || 'line',
  });

}
