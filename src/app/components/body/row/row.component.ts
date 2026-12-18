import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import {
  AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component,
  ElementRef, EventEmitter, HostBinding, Input,
  OnDestroy, OnInit, Renderer2,
  computed, effect, inject, input,
} from '@angular/core';

import { MatCheckbox, MatCheckboxChange } from '@angular/material/checkbox';
import { MatIcon } from '@angular/material/icon';

import { Subject, merge } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import {
  ReorderPosition,
  ReorderStrategy,
} from '../../../classes/reorder-controller';
import { SelectionController } from '../../../classes/selection-controller';
import { FsListDraggableListDirective } from '../../../directives/draggable-list/draggable-list.directive';
import { FsListRowClassOptions } from '../../../interfaces';
import { Column } from '../../../models/column.model';
import { Row, isChildRow, isChildTypeRow, isGroupFooterRow, isGroupRow } from '../../../models/row';
import { RowAction } from '../../../models/row-action.model';

import { FsRowActionsComponent } from './actions/actions.component';
import { FsCellComponent } from './cell/cell.component';


@Component({
  selector: '[fs-list-row]',
  templateUrl: './row.component.html',
  styleUrls: ['./row.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'this.rowCustomClass()',
  },
  standalone: true,
  imports: [
    NgTemplateOutlet,
    MatCheckbox,
    FsCellComponent,
    NgClass,
    FsRowActionsComponent,
    MatIcon,
    AsyncPipe,
  ],
})
export class FsRowComponent 
implements OnInit, AfterViewInit, OnDestroy {

  @HostBinding('attr.role')
  public role = 'row';

  /** Test hook (@firestitch/test): a record row, a group row or a group footer. */
  @HostBinding('attr.data-fs-part')
  public get fsPart(): string {
    if (isGroupRow(this.row())) {
      return 'group-row';
    }

    return isGroupFooterRow(this.row()) ? 'group-footer' : 'row';
  }

  /** Test hook: the record's id, when it has one. */
  @HostBinding('attr.data-fs-key')
  public get fsKey(): string | null {
    const id = (this.row()?.data as { id?: unknown })?.id;

    return id === undefined || id === null || id === '' ? null : String(id);
  }

  public row = input<Row>();

  @Input() public rowActionsRaw: any[] = [];
  @Input() public groupActionsRaw: any[] = [];
  @Input() public hasRowActions = false;
  @Input() public rowEvents: any = {};
  @Input() public rowClass;
  @Input() public restoreMode = false;
  @Input() public rowIndex: number;
  @Input() public columns: Column[];
  @Input() public selection: SelectionController | null;
  @Input() public rowRemoved: EventEmitter<any>;
  @Input() public activeFiltersCount: number;

  @Input()
  @HostBinding('class.drag-row')
  public reorderEnabled: boolean;

  @Input() public reorderPosition: ReorderPosition | null;
  @Input() public reorderStrategy: ReorderStrategy | null;
  @Input() public reorderMultiple: boolean;

  public readonly ReorderPosition = ReorderPosition;
  public readonly ReorderStrategy = ReorderStrategy;
  public rowActions: RowAction[] = [];
  public menuRowActions: RowAction[] = [];
  public inlineRowActions: RowAction[] = [];
  public restoreAction: RowAction;
  public selected = false;
  public indeterminateSelected: boolean | 'indeterminate' = false;

  public isGroupRow = computed(() => {
    return isGroupRow(this.row());
  });

  public isGroupFooterRow = computed(() => {
    return isGroupFooterRow(this.row());
  });

  public dragCellVisible = computed(() => {
    return !isGroupRow(this.row());
  });

  public rowCustomClass = computed(() => {
    if (!this.row()) {
      return;
    }

    let classes = ['fs-list-row'];

    if (this.rowIndex % 2 !== 0) {
      classes.push('fs-list-row-odd');
    }
    if (this.rowIndex % 2 === 0) {
      classes.push('fs-list-row-even');
    }

    if (isGroupRow(this.row())) {
      classes.push('fs-list-row-group');
    } else if (isChildRow(this.row())) {
      classes.push('fs-list-row-group-child');
    } else if (isGroupFooterRow(this.row())) {
      classes.push('fs-list-row-group-footer');
    } else {
      classes.push('fs-list-row-body');
    }

    if(this.rowEvents?.click) {
      classes.push('fs-list-row-clickable');
    }

    if (this.rowClass) {
      classes = [
        ...classes,
        ...this._getRowClasses(this.rowClass),
      ];
    }

    return classes.join(' ');
  });

  private _eventListeners = [];
  private _destroy$ = new Subject();
  // Torn down and recreated every time the row() wrapper swaps so the
  // per-wrapper data$/selection subscriptions don't keep firing for a wrapper
  // this DOM row no longer renders.
  private _rowDestroy$ = new Subject<void>();
  // The wrapper the imperative lifecycle wiring (ngOnInit/ngAfterViewInit)
  // subscribed to. The row() effect re-wires only when the wrapper differs
  // from this, so the first effect run (same wrapper) doesn't double-subscribe.
  private _wiredRow: Row | undefined;
  private _el = inject(ElementRef);
  private _cdRef = inject(ChangeDetectorRef);
  private _renderer = inject(Renderer2);
  private _draggableList = inject(FsListDraggableListDirective, { optional: true });

  constructor() {
    // With row-level trackBy (track row.data.id) a reload reuses this DOM row
    // but binds it to a brand-new Row wrapper holding fresh data. Re-wire the
    // wrapper-scoped subscriptions (actions refresh via data$, selection) so
    // row actions and selection reflect the new data instead of freezing on
    // the previous wrapper (IEB-T117).
    effect(() => {
      const currentRow = this.row();

      // Skip until lifecycle has done the first wiring, and skip the run where
      // the wrapper is the one lifecycle already wired (avoids double-subscribe).
      if (!currentRow || currentRow === this._wiredRow || !this._wiredRow) {
        return;
      }

      this._rowDestroy$.next();
      this._wiredRow = currentRow;
      this._initRowActions();
      this._initSelection();
    });
  }

  public get isDragDisabled(): boolean {
    return !this.selected && this.reorderMultiple && !!this.selection.selectedRows.size;
  }

  @HostBinding('class.multiple-selection')
  public get isMultipleSelection() {
    const multiple = this.reorderMultiple;

    return multiple && this.selected;
  }

  public get leftDragDropEnabled(): boolean {
    return this.reorderEnabled
      && this.reorderPosition === ReorderPosition.Left
      && this.activeFiltersCount === 0;
  }

  public get rightDragDropEnabled(): boolean {
    return this.reorderEnabled
      && this.reorderPosition === ReorderPosition.Right
      && this.activeFiltersCount === 0;
  }

  public ngOnInit() {
    if (this.row()) {
      this._initRowActions();
      this._initRowEvents();
    }
  }

  public ngAfterViewInit(): void {
    this._initSelection();
    // Record the wrapper lifecycle just wired; from here the row() effect
    // re-wires the wrapper-scoped subscriptions whenever the wrapper swaps.
    this._wiredRow = this.row();
  }

  public updateRowActions() {
    this.rowActions
      .forEach((action) => {
        action.checkShowStatus(this.row().data, this.rowIndex);
        action.checkDisabledStatus(this.row().data, this.rowIndex);
        action.updateLink(this.row().data);
      });
      
    this._filterActionsByCategories();
  }

  public ngOnDestroy() {
    this._eventListeners.forEach((listener) => {
      listener();
    });

    this._rowDestroy$.next();
    this._rowDestroy$.complete();
    this._destroy$.next(null);
    this._destroy$.complete();
  }

  /**
   * Select row by checkbox
   *
   * @param event
   */
  public selectRow(event: MatCheckboxChange) {
    this.selection.rowSelectionChange(this.row(), event.checked);
    this._cdRef.markForCheck();
  }

  /**
   * Track By for improve change detection
   *
   * @param index
   */
  public trackByFn(index) {
    return index;
  }

  public dragStart(event) {
    if (this.reorderEnabled && !this.isDragDisabled) {
      event.preventDefault();
      event.stopPropagation();

      this._draggableList.dragStart(this._el.nativeElement);
    }
  }

  private _initRowEvents() {
    Object.keys(this.rowEvents || {})
      .forEach((event) => {
        const listener = this._renderer
          .listen(this._el.nativeElement, event, (evt) => {
            this.rowEvents[event]({
              event: evt,
              row: this.row().data,
              rowIndex: this.rowIndex,
            });
          });

        this._eventListeners.push(listener);
      });
  }

  private _initRowActions() {
    if(isGroupRow(this.row())) {
      if (this.row() && this.groupActionsRaw) {
        this.rowActions = this.groupActionsRaw.map((action) => new RowAction(action));

        this._filterActionsByCategories();
      }
    } else if (this.rowActionsRaw) {
      this.rowActions = this.rowActionsRaw.map((action) => new RowAction(action));

      this._filterActionsByCategories();
    }

    merge(
      this.row().data$,
      this.row().actionsUpdated$,
    )
      .pipe(
        takeUntil(this._rowDestroy$),
        takeUntil(this._destroy$),
      )
      .subscribe(() => {
        this.updateRowActions();
        this._cdRef.markForCheck();
      });
  }

  private _getRowClasses(rowClass): string[] {
    const classes = [];
    const currentRow = this.row();
    const options: FsListRowClassOptions = {
      index: this.rowIndex,
      type: currentRow.type,
    };

    if (isGroupRow(currentRow)) {
      options.groupIndex = currentRow.index;
    } else if (isChildTypeRow(currentRow)) {
      options.groupIndex = currentRow.parent.index;
    }

    const resultClass = rowClass(this.row().data, options);
    if(resultClass) {
      if (typeof resultClass === 'string') {
        classes.push(resultClass);
      } else if (typeof resultClass === 'object') {
        const keys = Object.keys(resultClass);
        for (const k of keys) {
          if (resultClass[k] === true) {
            classes.push(k);
          }
        }
      }
    }

    return classes;
  }

  /**
   * Subscribe to selection change events
   */
  private _initSelection() {
    if (this.selection && this.row()) {
      this.selected = this.selection.isRowSelected(this.row().data);

      this.selection.selectionChange$
        .pipe(
          // // Would like to respond only when checkbox on top is changed
          // // or was clicked "Select All" in selection dialog
          // filter(({type}) => {
          //   return type === SelectionChangeType.AllVisibleSelectionChange
          //     || type === SelectionChangeType.SelectedAll;
          // }),
          takeUntil(this._rowDestroy$),
          takeUntil(this._destroy$),
        )
        .subscribe(() => {
          const currentRow = this.row();

          this.selected = currentRow && this.selection.isRowSelected(currentRow.data);

          if (isGroupRow(currentRow)) {
            const groupSelection = this.selection.isGroupSelected(currentRow);

            if (groupSelection === 'indeterminate') {
              this.selected = true;
              this.indeterminateSelected = true;
            } else {
              this.selected = groupSelection;
              this.indeterminateSelected = false;
            }
          }

          this._cdRef.markForCheck();
        });
    }
  }

  private _filterActionsByCategories() {
    this.menuRowActions = [];
    this.inlineRowActions = [];
    this.restoreAction = null;

    this.rowActions.forEach((action) => {

      if (!action.visible) {
        return;
      }

      if (action.menu && !action.restore) {
        this.menuRowActions.push(action);
      } else if (!action.menu && !action.restore) {
        this.inlineRowActions.push(action);
      } else if (action.restore) {
        this.restoreAction = action;
      }
    });
  }
}
