import { FsFile } from '@firestitch/file';
import {
  ChangeFn,
  FilterConfig,
  FsFilterAction,
  FsFilterAutoReload,
  IFilterConfigDateItem,
  IFilterConfigItem,
  IFilterSavedFiltersConfig,
} from '@firestitch/filter';
import { FsListTableStyle } from '@firestitch/list/table';
import {
  FsSelectionActionSelected,
  FsSelectionDialogConfigAction,
  SelectionRef,
} from '@firestitch/selection';

import { Observable } from 'rxjs';

import { ReorderPosition } from '../classes/reorder-controller';
import { ActionType } from '../enums/action-type.enum';
import { PaginationStrategy } from '../enums/pagination-strategy.enum';
import { RowType } from '../enums/row-type.enum';
import { FsListState } from '../enums/state.enum';


export interface FsPaging {
  limits?: number[];
  limit?: number;
  page?: number;
  pages?: number;
  records?: number;
  strategy?: PaginationStrategy;
}

/**
 * List configuration. Use `FsListConfig<YourRow>` so `fetch` / `rowClass` / `cellRowType`
 * share one row type (CDK-style). Defaults to `any` for backward compatibility.
 */
export interface FsListConfig<TRow = any> {
  /**
   * Optional row typing anchor (e.g. `{} as MyRow`). Applied to every `fs-list-cell`
   * (and group header/footer cells) that does not set its own `[rowType]` / `[configTyping]`.
   * Overridable per list via `[cellRowType]` on `fs-list`.
   */
  cellRowType?: TRow;
  heading?: string;
  trackBy?: string;
  subheading?: string;
  status?: boolean;
  rowHoverHighlight?: boolean;
  chips?: boolean;
  column?: FsListColumnConfig;
  breakpoints?: FsListBreakpointsConfig;
  autoFocus?: boolean;
  queryParam?: boolean;
  paging?: FsPaging | false;
  loadMore?: FsListLoadMoreConfig | boolean;
  columnDefaults?: any;
  filters?: (IFilterConfigItem | IFilterConfigDateItem)[];
  /**
   * Baseline `FsFilter` configuration. Any keys set here are used as defaults for the
   * underlying filter; the list's own dedicated config options (`filters`, `chips`,
   * `queryParam`, `autoReload`, `savedFilters`, `heading`, etc.) take precedence where
   * they overlap. Use this to reach filter options the list does not surface directly,
   * e.g. `{ minSecondaryItems: 3, maxEnabled: 5 }`.
   */
  filterConfig?: Partial<FilterConfig>;
  savedFilters?: IFilterSavedFiltersConfig;
  persist?: FsListPersitance;
  /**
   * Lets a person drag a column heading's right edge to make the column wider or narrower,
   * and keeps the widths in the browser so the list looks the same next time. Kept apart
   * from `persist`: widths are saved even when filters, paging and sorting are not.
   */
  resize?: FsListResize;
  rowActions?: (FsListRowActionGroup | FsListRowAction)[];
  rowActionsHover?: boolean;
  rowClass?: (row: TRow, options?: FsListRowClassOptions) => string;
  rowHover?: boolean;
  actions?: FsListAction[];
  fetch?: FsListFetchFn<TRow>;
  afterFetch?: FsListAfterFetchFn<TRow>;
  beforeFetch?: FsListBeforeFetchFn;
  afterContentInit?: FsListAfterContentInitFn<TRow>;
  afterInit?: FsListAfterInitFn;
  selection?: FsListSelectionConfig;
  initialFetch?: boolean;
  rowEvents?: { [name: string]: (event) => void };
  header?: FsListHeaderConfig;
  cell?: FsListCellConfig;
  footer?: FsListFooterConfig;
  reorder?: FsListReorderConfig;
  sorts?: FsListSortsConfig[];
  group?: FsListGroupConfig;
  sort?: FsListSortConfig;
  restore?: FsListRestoreConfig;
  noResults?: FsListNoResultsConfig;
  error?: FsListErrorConfig;
  emptyState?: FsListEmptyStateConfig;
  filterInit?: ChangeFn;
  filterChange?: ChangeFn;
  reload?: boolean;
  style?: FsListTableStyle;
  autoReload?: FsFilterAutoReload;
}

export interface FsListGroupConfig {
  enabled?: boolean;
  /**
   * Whether a group starts open (default true), or a function given the group (what groupBy
   * returned) saying it for each one. A reload keeps each group open or closed as it was left,
   * matched by compareBy; only a group the list has not shown before starts this way.
   */
  initialExpand?: boolean | ((group: any) => boolean);
  groupBy?: (row: any) => any;
  compareBy?: (row: any) => any;
  footer?: (
    row: { [key: string]: any },
    group?: {
      [key: string]: any;
      children: {
        [key: string]: any;
      }[];
    },
  ) => boolean;
  actions?: (FsListRowActionGroup | FsListRowAction)[];
}

export interface FsListLoadMoreConfig {
  enabled?: boolean,
  label?: string;
  buttonColor?: 'primary' | 'accent' | 'warn';
  buttonType?: 'flat' | 'raised' | 'stroked' | 'basic';
}

export interface FsListReorderConfig {
  start?: () => void;
  moved?: FsListReorderMovedCallback;
  done?: FsListReorderDoneCallback;
  moveDrop?: FsListReorderMoveInGroupCallback;
  position?: ReorderPosition;
  disabled?: boolean;
  toggle?: boolean;
  label?: string;
  menu?: boolean;
  multiple?: boolean;
  status?: boolean;
}

export type FsListReorderMovedCallback
  = (rows: FsListReorderData[]) => void;

export type FsListReorderDoneCallback
  = (rows: FsListReorderData[]) => void | Observable<any>;

export interface FsListReorderData {
  type: RowType;
  data: any;
  parent: FsListReorderData;
}

export type FsListReorderMoveInGroupCallback =
  (data: { row1: any; row2: any; group1: any; group2: any }) => boolean;

export interface FsListHeaderConfig {
  className?: string;
  align?: string;
}

export interface FsListCellConfig {
  className?: string;
  align?: string;
}

export interface FsListFooterConfig {
  className?: string;
  align?: string;
}

export interface FsListSortsConfig {
  name: string;
  value: string;
  direction?: 'asc' | 'desc';
}

export interface FsListSortConfig {
  value: string;
  direction?: 'asc' | 'desc';
}

export interface FsListRestoreConfig {
  query?: any;
  filter?: boolean | string;
  filterLabel?: string;
  menuLabel?: string;
  click?: (row: FsListAbstractRow, event?: any) => void | Observable<any>;
  reload?: boolean;
}


export interface FsListNoResultsConfig {
  message?: string;
}

export interface FsListErrorConfig {
  message?: string;
}

export interface FsListSelectionConfig {
  actions?: FsSelectionDialogConfigAction[];
  actionSelected?: (action: FsListActionSelected) => Observable<boolean>;
  allSelected?: () => void;
  cancelled?: () => void;
  disabled?: boolean;
  selectAll?: boolean;
  selectable?: (row: FsListAbstractRow, index: number) => boolean;
  selectionChanged?: (data: any, selectedAll: boolean, selectionRef: SelectionRef) =>
    FsSelectionDialogConfigAction[] | Observable<FsSelectionDialogConfigAction[] | void> | void;
}

export interface FsListFetchSubscription {
  loadOffset?: boolean;
  scrollIntoView?: boolean;
}

export type FsListAction = { customize?: boolean } & FsFilterAction;

export interface FsListRowActionGroup {
  label?: string;
  rowActions: FsListRowAction[];
}

export interface FsListRowAction {
  label?: string | FsListRowActionLabelFn;
  type?: ActionType;
  className?: string;
  icon?: string | ((row: any) => string);
  menu?: boolean;
  click?: (row, event, index) => void;
  link?: FsListRowActionLinkFn;
  file?: FsListRowActionFile;
  show?: (row, index: number) => boolean;
  /**
   * Shows the action greyed out and unclickable for a row, in place of hiding it.
   * A hidden action (see `show`) stays hidden even when it is also disabled.
   */
  disabled?: boolean | FsListRowActionDisabledFn;
  /**
   * Explains why the action is unavailable. Shown on hover, only while the action is disabled.
   */
  disabledTooltip?: string | FsListRowActionDisabledTooltipFn;
  remove?: FsListRowActionRemove | boolean;
  restore?: boolean;
}

export type FsListRowActionDisabledFn = (row, index: number) => boolean;

export type FsListRowActionDisabledTooltipFn = (row, index: number) => string;

export interface FsListRowActionRemove {
  title?: string;
  template?: string;
}

export type FsListRowActionFileFn = (selection: FsFile | FsFile[], row: FsListAbstractRow, index: number) => void;

export type FsListRowActionLinkFn = (row: FsListAbstractRow) => FsListRowActionLink;

export type FsListRowActionLabelFn = (row: FsListAbstractRow) => string;

export interface FsListRowActionFile {
  select: FsListRowActionFileFn;
  error?: (error: unknown) => void;
  multiple?: boolean;
  accept?: string;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  imageQuality?: number;
}

export interface FsListRowActionLink {
  link: any[] | string;
  queryParams?: Record<string, any>;
  target?: string;
}

export interface FsListAbstractRow {
  [name: string]: any;
}

export type FsListTrackByFn = (row: FsListAbstractRow, index?: number) => boolean;

export type FsListTrackByTargetRowFn = (listRow: FsListAbstractRow, targetRow?: FsListAbstractRow) => boolean;

export type FsListColumnLoadFn = () => Observable<FsListColumn[]>;

export type FsListColumnChangeFn = (listColumns: FsListColumn[]) => void;

export type FsListColumnTitleFn = (name: string, defaultTitle: string) => string;

export type FsListColumnTooltipFn = (name: string, show: boolean, disabled: boolean) => string;

export type FsListColumnDisabledFn = (name: string) => boolean;

export type FsListColumnSelectedFn = (name: string, show: boolean) => boolean;

export interface FsListColumnConfig {
  load?: FsListColumnLoadFn;
  change?: FsListColumnChangeFn;
  init?: FsListColumnChangeFn;
  title?: FsListColumnTitleFn;
  selected?: FsListColumnSelectedFn;
}

/**
 * A named width, matching the `$break-*` scale in `@firestitch/style`:
 * xs 599px, sm 1023px, md 1439px, lg 1919px.
 */
export type FsListBreakpointSize = 'xs' | 'sm' | 'md' | 'lg';

/**
 * A width a list responds at, inclusive: a named size, or px as `1000`, `'1000'` or `'1000px'`.
 * `(string & {})` keeps the size names in autocomplete while still accepting a px string.
 */
export type FsListBreakpointWidth = FsListBreakpointSize | number | (string & {});

/**
 * Controls how `<fs-list-breakpoint>` sets and the `hideAt` / `showAt` columns decide what
 * width the list is at.
 */
export interface FsListBreakpointsConfig {
  /**
   * Measure the list's own container instead of the viewport. Defaults to `true`, which is
   * what you want for a list inside a dialog, drawer or narrow flex column -- the viewport
   * width lies about how much room the table actually has.
   *
   * Set `false` to match on viewport media queries instead, which costs no JS between
   * thresholds and is SSR-safe.
   */
  container?: boolean;

  /**
   * Dead band in px around each threshold, so a container parked exactly on a breakpoint
   * cannot oscillate between two sets on sub-pixel reflows. Container mode only.
   * Defaults to 24.
   */
  hysteresis?: number;
}

export interface FsListColumn {
  name: string;
  show?: boolean;
  customizable?: boolean;
}

export interface FsListActionSelected extends FsSelectionActionSelected {
  selected: any[];
}

export interface FsListEmptyStateConfig {
  validate: FsListStateValidationFn;
}

export interface FsListFetchOptions {
  state: FsListState;
}

export interface FsListPersistanceConfig {
  name?: string;
  timeout?: number;
  persistFilter?: boolean;
  persistPaging?: boolean;
  persistSorting?: boolean;
  persistColumn?: boolean;
  persistQuery?: boolean;
}

export type FsListPersitance = boolean | FsListPersistanceConfig;

export interface FsListResizeConfig {
  /**
   * What the saved widths are kept under. Give one when the same list appears in more than
   * one place and should share its widths, or when two lists on one page share their column
   * names. Without it a list is known by its page and its column names, or, in a dialog or
   * drawer, by its column names alone, so it keeps its widths wherever the dialog opens.
   * Defaults to `persist.name` when that is set.
   */
  name?: string;
}

export type FsListResize = boolean | FsListResizeConfig;
export type FsListStateValidationFn = (filters: any, rows: FsListAbstractRow[]) => boolean;
export type FsListFetchFn<TRow = any> =
  (query: Record<string, any>, options: FsListFetchOptions) =>
    Observable<{ data: TRow[]; paging?: FsPaging }>;

export type FsListAfterFetchFn<TRow = any> =
  (query: Record<string, any>, data: TRow[]) => void;

export type FsListBeforeFetchFn =
  (query) => Observable<Record<string, any>>;

export type FsListAfterContentInitFn<TRow = any> =
  (query: Record<string, any>, data: TRow[]) => void;

export interface FsListRowClassOptions {
  index: number;
  groupIndex?: number;
  type?: RowType;
}

export type FsListAfterInitFn = (listComponent: any) => void;
