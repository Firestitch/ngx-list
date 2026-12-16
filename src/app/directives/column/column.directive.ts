import {
  ContentChild,
  ContentChildren,
  Directive,
  Input,
  QueryList,
  TemplateRef,
  isDevMode,
} from '@angular/core';

// Directives
import { parseBreakpointWidth } from '../../classes/breakpoint-controller';
import { CellConfig, FsListBreakpointWidth } from '../../interfaces';
import { ColumnAttributes } from '../../models/column-attributes';
import { FsListCellDirective } from '../cell/cell.directive';
import { FsListFooterDirective } from '../footer/footer.directive';
import { FsListGroupExpandTriggerDirective } from '../group-expand-trigger/group-expand-trigger.directive';
import { FsListGroupFooterDirective } from '../group-footer/group-footer.directive';
import { FsListGroupHeaderDirective } from '../group-header/group-header.directive';
import { FsListHeaderDirective } from '../header/header.directive';


@Directive({
    selector: 'fs-list-column',
    standalone: true,
})
export class FsListColumnDirective {

  // Header
  @ContentChild(FsListHeaderDirective, { read: TemplateRef, static: true })
  public headerTemplate: TemplateRef<any>;

  @ContentChild(FsListHeaderDirective, { static: true })
  public headerConfigs: CellConfig;

  // Group
  @ContentChild(FsListGroupHeaderDirective, { read: TemplateRef, static: true })
  public groupHeaderTemplate: TemplateRef<any>;

  @ContentChild(FsListGroupHeaderDirective, { static: true })
  public groupHeaderConfigs: CellConfig;

  // Group Footer
  @ContentChild(FsListGroupFooterDirective, { read: TemplateRef, static: true })
  public groupFooterTemplate: TemplateRef<any>;

  @ContentChild(FsListGroupFooterDirective, { static: true })
  public groupFooterConfigs: CellConfig;

  // Trigger
  @ContentChildren(FsListGroupExpandTriggerDirective, { descendants: true })
  public expandTrigger: QueryList<FsListGroupExpandTriggerDirective>;

  // Cell
  @ContentChild(FsListCellDirective, { read: TemplateRef, static: true })
  public cellTemplate: TemplateRef<any>;

  @ContentChild(FsListCellDirective, { static: true })
  public cellConfigs: CellConfig;

  // Footer
  @ContentChild(FsListFooterDirective, { read: TemplateRef, static: true })
  public footerTemplate: TemplateRef<any>;

  @ContentChild(FsListFooterDirective, { static: true })
  public footerConfigs: CellConfig;

  private readonly _columnAttributes = new ColumnAttributes();

  constructor() {}

  public get attributes(): ColumnAttributes {
    return this._columnAttributes;
  }

  @Input('show')
  public set visible(value: boolean) {
    this._columnAttributes.visible = value;
  }

  /**
   * Drop this column at this width and narrower: a size name (`'xs'`, `'sm'`, `'md'`,
   * `'lg'`) or px. The column stays in the sort menu and the customize dialog -- only the
   * table stops rendering it.
   */
  @Input()
  public set hideAt(value: FsListBreakpointWidth) {
    this._columnAttributes.hideAt = this._parseWidth('hideAt', value);
  }

  /**
   * The inverse of `hideAt`: render this column only at this width and narrower. For the
   * compact cell that stands in for the columns a narrow list drops.
   */
  @Input()
  public set showAt(value: FsListBreakpointWidth) {
    this._columnAttributes.showAt = this._parseWidth('showAt', value);
  }

  @Input()
  public set title(value: string) {
    this._columnAttributes.title = value;
  }

  /** Shown when the column heading is hovered: what the column means */
  @Input()
  public set tooltip(value: string) {
    this._columnAttributes.tooltip = value;
  }

  @Input()
  public set name(value: string) {
    this._columnAttributes.name = value;
  }

  @Input()
  public set customizable(value: boolean) {
    this._columnAttributes.customizable = value;
  }

  /**
   * In a list with `resize` on, `false` keeps this column at its own width: no handle on
   * its heading's edge
   */
  @Input()
  public set resizable(value: boolean) {
    this._columnAttributes.resizable = value;
  }

  @Input()
  public set sortable(value: boolean) {
    this._columnAttributes.sortable = value;
  }

  @Input()
  public set sortableDefault(value: boolean) {
    this._columnAttributes.sortableDefault = value;
  }

  @Input()
  public set sortableDirection(value: 'asc' | 'desc') {
    this.sortable = true;
    this._columnAttributes.direction = value;
  }

  /**
   * @deprecated
   */
  @Input()
  public set direction(value: 'asc' | 'desc') {
    this._columnAttributes.direction = value;
  }

  @Input()
  public set align(value: string) {
    this._columnAttributes.align = value;
  }

  @Input()
  public set width(value: string) {
    this._columnAttributes.width = value;
  }

  @Input('class')
  public set className(value: string | string[]) {
    this._columnAttributes.className = value;
  }

  private _parseWidth(input: string, value: FsListBreakpointWidth): number | null {
    const width = parseBreakpointWidth(value);

    // An empty binding just clears the input; anything else unparseable is a typo.
    if (isDevMode() && width === null && value !== null && value !== undefined && value !== '') {
      console.warn(
        `[fs-list-column] Ignoring invalid ${input} "${value}". ` +
        `Expected a size name or a pixel value, e.g. [${input}]="'sm'" or [${input}]="800".`,
      );
    }

    return width;
  }

}
