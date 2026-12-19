import { AsyncPipe, NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';

import { FsRowComponent } from '../../body/row/row.component';

import { FsFooterCellComponent } from './footer-cell/footer-cell.component';


@Component({
  selector: '[fs-list-footer-row]',
  templateUrl: './footer-row.component.html',
  styleUrls: ['./footer-row.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    AsyncPipe,
    FsFooterCellComponent,
    NgClass,
  ],
})
export class FsFooterRowComponent extends FsRowComponent {

  // The footer row has no row() of its own -> the inherited getter would read
  // row().type on undefined and throw. It is also not a record row, so the
  // test harness must not count it among the list's rows.
  public override get fsPart(): string {
    return 'footer';
  }

}
