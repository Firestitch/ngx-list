import { AsyncPipe, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
} from '@angular/core';

import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';

import { ResizeController } from '../../../classes/resize-controller';
import { FsCellComponent } from '../../body/row/cell/cell.component';


@Component({
  selector: '[fs-head-cell]',
  templateUrl: './head-cell.component.html',
  styleUrls: ['./head-cell.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    NgTemplateOutlet,
    MatIcon,
    MatTooltip,
    AsyncPipe,
  ],
})
export class FsHeadCellComponent extends FsCellComponent implements OnInit, OnChanges, OnDestroy {

  // Overrides the inherited 'gridcell' from FsCellComponent. A head cell labels
  // its column, it is not data -> without this the <th> announces as a data cell
  // and nothing in the grid exposes a column header for its cells to associate
  // with (CC-T3892).
  public override role = 'columnheader';

  public override fsPart = 'header';

  public cellContext: any = {};

  private _resize = inject(ResizeController, { optional: true });
  private _el = inject<ElementRef<HTMLTableCellElement>>(ElementRef);

  public override ngOnInit(): void {
    super.ngOnInit();
    this._resize?.attach(this.column, this._el.nativeElement);
  }

  // A rebuild of the columns can hand this same cell a new column of the same uid
  public override ngOnChanges(changes: SimpleChanges): void {
    super.ngOnChanges(changes);

    if (changes.column && !changes.column.firstChange) {
      this._resize?.attach(this.column, this._el.nativeElement);
    }
  }

  public override ngOnDestroy(): void {
    this._resize?.detach(this._el.nativeElement);
    super.ngOnDestroy();
  }

  public initCellContext() {
    this.cellContext.value = this.column.title;
  }
}
