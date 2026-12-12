import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { MatAnchor, MatFabAnchor, MatMiniFabAnchor } from '@angular/material/button';

import { FsFile } from '@firestitch/file';

import { FsListRowActionLink } from '../../../../../interfaces';
import { Row } from '../../../../../models/row';
import { RowAction } from '../../../../../models/row-action.model';
import { FsRowInlineButtonContentComponent } from '../button-content/button-content.component';


/**
 * The links of the inline row actions live apart from the buttons because from Angular Material 20
 * MatAnchor is the same class as MatButton (and so on for the fab pairs): a template that uses both
 * gets the class twice and Angular throws NG0300 on every button in it.
 */
@Component({
  selector: 'fs-list-row-inline-link',
  templateUrl: './link.component.html',
  styles: [':host { display: contents; }'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    RouterLink,
    MatAnchor,
    MatFabAnchor,
    MatMiniFabAnchor,
    FsRowInlineButtonContentComponent,
  ],
})
export class FsRowInlineLinkComponent {

  @Input()
  public rowAction: RowAction;

  // Handed over on its own: the row action is updated in place, this is replaced with it
  @Input()
  public link: FsListRowActionLink;

  @Input()
  public row: Row;

  @Output()
  public fileSelect = new EventEmitter<FsFile | FsFile[]>();

  public fileSelected(event: FsFile | FsFile[]): void {
    this.fileSelect.emit(event);
  }
}
