import { AsyncPipe, NgClass } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';

import {
  MatButton,
  MatFabButton,
  MatMiniFabButton,
} from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';

import { FsFile } from '@firestitch/file';

import { Row } from '../../../../models/row';
import { RowAction } from '../../../../models/row-action.model';

import { FsRowInlineButtonContentComponent } from './button-content/button-content.component';
import { FsRowInlineIconButtonComponent } from './icon-button/icon-button.component';
import { FsRowInlineIconLinkComponent } from './icon-link/icon-link.component';
import { FsRowInlineLinkComponent } from './link/link.component';


@Component({
  selector: 'fs-list-row-inline-action',
  styleUrls: ['./inline-action.component.scss'],
  templateUrl: './inline-action.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    NgClass,
    MatButton,
    MatFabButton,
    MatMiniFabButton,
    AsyncPipe,
    MatTooltip,
    FsRowInlineButtonContentComponent,
    FsRowInlineIconButtonComponent,
    FsRowInlineIconLinkComponent,
    FsRowInlineLinkComponent,
  ],
})
export class FsRowInlineActionComponent {

  @Input()
  public rowAction: RowAction;

  @Input()
  public row: Row;

  @Output()
  public clicked = new EventEmitter();

  @Output()
  public fileSelect = new EventEmitter<FsFile | FsFile[]>();

  public actionClick(event: Event): void {
    this.clicked.emit(event);
  }

  public fileSelected(event: FsFile | FsFile[]): void {
    this.fileSelect.emit(event);
  }
}
