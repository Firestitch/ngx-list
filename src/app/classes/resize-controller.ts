import { Location } from '@angular/common';
import { afterNextRender, inject, Injectable, Injector, NgZone } from '@angular/core';

import { getNormalizedPath } from '@firestitch/common';
import { FsStore } from '@firestitch/store';

import { Observable, Subject } from 'rxjs';

import { FsListResize } from '../interfaces';
import { ColumnSet } from '../models/column-set.model';
import { Column } from '../models/column.model';

import { ColumnsController } from './columns-controller';


/** How close to a heading's right edge, in px, the pointer grabs it */
const HANDLE_WIDTH = 6;

/** The narrowest a person can drag a column, so a column can't be lost altogether */
const MIN_WIDTH = 40;

/** Kept apart from `fs-list-persist`, so widths save when a list persists nothing else */
const STORE_KEY = 'fs-list-widths';

/** Set key -> column name -> width in px */
type ListWidths = Record<string, Record<string, number>>;

interface Drag {
  th: HTMLTableCellElement;
  column: Column;
  previous: number | null;
  startX: number;
  /** Where the column's right edge was as it was pressed */
  startEdge: number;
  startWidth: number;
  width: number;
  guide: HTMLElement;
}


/**
 * Column resizing: the handle on each heading's right edge, the widths columns are dragged
 * to, and the widths kept in the browser.
 *
 * Only a column a person dragged has a width. Its heading is given it and its cells cut off
 * what doesn't fit (`fs-list-col-sized` in the list's styles), and every other column is
 * laid out by its content as in any list, so those still grow and shrink with the page and
 * with each page of rows. While a column is dragged they make room for it as they would
 * for a narrower page. A sized column's width is also the least it takes, so a page too
 * narrow for it and the others' content scrolls rather than squeezing it.
 */
@Injectable()
export class ResizeController {

  public enabled = false;

  private _name: string = null;
  private _inDialog = false;
  private _key: string = null;
  private _columns: ColumnsController = null;
  private _cells = new Map<HTMLTableCellElement, Column>();
  private _listeners = new Map<HTMLTableCellElement, () => void>();
  private _drag: Drag = null;
  private _suppressClick = false;
  private _applyScheduled = false;
  private _changes$ = new Subject<void>();
  private _store = inject(FsStore);
  private _location = inject(Location);
  private _zone = inject(NgZone);
  private _injector = inject(Injector);

  /** Emits whenever a column's width is saved or cleared */
  public get changes$(): Observable<void> {
    return this._changes$.asObservable();
  }

  public get hasWidths(): boolean {
    return !!this._columns?.sets
      .some((set) => set.columns.some((column) => column.resizedWidth() !== null));
  }

  /**
   * @param persistName the list's `persist.name`, which names its widths too unless
   * `resize.name` says otherwise
   */
  public init(config: FsListResize, persistName: string, inDialog: boolean): void {
    this.enabled = !!config;
    this._name = (config === true || !config ? null : config.name) || persistName || null;
    this._inDialog = inDialog;
  }

  /**
   * Give the columns the widths saved for this list. Called each time the columns are
   * built, since a list's key is made from its column names.
   */
  public restore(columns: ColumnsController): void {
    this._columns = columns;

    if (!this.enabled) {
      return;
    }

    const names = this._columnNames();
    this._key = this._listKey(names);
    const widths = this._savedWidths(names);

    columns.sets.forEach((set) => {
      const setWidths = widths[this._setKey(set)] || {};

      set.columns.forEach((column) => {
        const width = setWidths[column.name];
        column.resizedWidth.set(column.resizable && width > 0 ? width : null);
      });
    });

    this._changes$.next();
    this._scheduleApply();
  }

  /**
   * A heading cell is on the page. Called again when the cell is handed another column.
   */
  public attach(column: Column, th: HTMLTableCellElement): void {
    if (!this.enabled) {
      return;
    }

    this.detach(th);
    this._cells.set(th, column);

    if (column.resizable) {
      this._listeners.set(th, this._listen(th, column));
    }

    this._scheduleApply();
  }

  public detach(th: HTMLTableCellElement): void {
    this._listeners.get(th)?.();
    this._listeners.delete(th);

    if (this._cells.delete(th)) {
      this._scheduleApply();
    }
  }

  /** Every column back to its own width, at every breakpoint */
  public reset(): void {
    this._columns?.sets.forEach((set) => {
      set.columns.forEach((column) => column.resizedWidth.set(null));
    });

    this._save();
    this._apply();
  }

  // ---------------------------------------------------------------------------------------
  // Layout
  // ---------------------------------------------------------------------------------------

  /**
   * Many cells come and go in one render (a breakpoint swaps every one), so the widths are
   * given once, after the render, rather than once per cell.
   */
  private _scheduleApply(): void {
    if (this._applyScheduled) {
      return;
    }

    this._applyScheduled = true;
    afterNextRender(() => {
      this._applyScheduled = false;
      this._apply();
    }, { injector: this._injector });
  }

  /** Give each heading its column's width, or as the filler, the least it takes */
  private _apply(): void {
    const cells = this._headCells();
    const filler = this._filler(cells);

    cells.forEach((th) => {
      const width = this._width(th);

      th.style.width = width && th !== filler ? `${width}px` : '';
      th.style.minWidth = width ? `${width}px` : '';
    });
  }

  /**
   * The width a heading's column was dragged to, or is being dragged to; null for a column
   * with none and for a structural cell
   */
  private _width(th: HTMLTableCellElement): number | null {
    if (this._drag?.th === th) {
      return this._drag.width;
    }

    return this._cells.get(th)?.resizedWidth() ?? null;
  }

  /**
   * Once every resizable column has a width, the last one's is the least it takes, so it
   * fills the room the others leave: the browser would otherwise spread that room across
   * all of them, each wider than it was dragged to. Never the column being dragged, whose
   * edge follows the pointer, and never one that can't be resized, which a person couldn't
   * narrow again.
   */
  private _filler(cells: HTMLTableCellElement[]): HTMLTableCellElement | null {
    const resizable = cells
      .filter((th) => this._cells.get(th)?.resizable && this._drag?.th !== th);

    return resizable.every((th) => !!this._width(th))
      ? resizable[resizable.length - 1] ?? null
      : null;
  }

  /** The heading row's cells, structural ones included */
  private _headCells(): HTMLTableCellElement[] {
    const th = Array.from(this._cells.keys()).find((cell) => cell.isConnected);
    const row = th?.parentElement as HTMLTableRowElement;

    return Array.from(row?.cells ?? []);
  }

  // ---------------------------------------------------------------------------------------
  // Dragging
  // ---------------------------------------------------------------------------------------

  /**
   * The handle is the heading's last few px rather than an element of its own: an element
   * would have to be placed against the cell, and a cell that places its content breaks the
   * fill a line list paints behind its heading row from the row's first cell.
   *
   * Every listener runs outside Angular, so moving the pointer costs no change detection.
   *
   * @returns what takes the listeners off again
   */
  private _listen(th: HTMLTableCellElement, column: Column): () => void {
    const listeners: [string, (event: Event) => void, boolean?][] = [
      ['pointerdown', (event) => this._pointerDown(event as PointerEvent, th, column)],
      ['pointermove', (event) => this._pointerMove(event as PointerEvent, th)],
      ['pointerup', () => this._pointerUp()],
      ['pointercancel', () => this._pointerUp()],
      ['pointerleave', () => th.classList.remove('fs-list-col-resize-hover')],
      ['dblclick', (event) => this._doubleClick(event as MouseEvent, th, column)],
      // Capturing, so a press on the handle never reaches the heading's own click, which sorts
      ['click', (event) => this._click(event), true],
    ];

    this._zone.runOutsideAngular(() => {
      listeners.forEach(([name, fn, capture]) => th.addEventListener(name, fn, capture));
    });

    return () => {
      listeners.forEach(([name, fn, capture]) => th.removeEventListener(name, fn, capture));
    };
  }

  private _onHandle(event: MouseEvent, th: HTMLTableCellElement): boolean {
    const right = th.getBoundingClientRect().right;

    return event.clientX <= right && right - event.clientX <= HANDLE_WIDTH;
  }

  private _pointerDown(event: PointerEvent, th: HTMLTableCellElement, column: Column): void {
    this._suppressClick = false;

    if (event.button !== 0 || event.pointerType === 'touch' || !this._onHandle(event, th)) {
      return;
    }

    event.preventDefault();
    this._suppressClick = true;
    th.setPointerCapture(event.pointerId);

    // Widths are whole px
    const startWidth = Math.round(th.getBoundingClientRect().width);
    this._drag = {
      th,
      column,
      previous: column.resizedWidth(),
      startX: event.clientX,
      startEdge: th.getBoundingClientRect().right,
      startWidth,
      width: startWidth,
      guide: this._showGuide(th.closest('table')),
    };

    // The column is sized from here on, so its cells cut their content off as it narrows
    this._zone.run(() => column.resizedWidth.set(startWidth));
    this._apply();
    th.classList.add('fs-list-col-resizing');
    document.documentElement.classList.add('fs-list-column-resizing');
    this._moveGuide();
  }

  private _pointerMove(event: PointerEvent, th: HTMLTableCellElement): void {
    if (!this._drag) {
      th.classList.toggle('fs-list-col-resize-hover', this._onHandle(event, th));

      return;
    }

    this._follow(this._drag.startEdge + event.clientX - this._drag.startX);
    this._moveGuide();
  }

  /**
   * Bring the dragged edge to the pointer. The columns with no width make room for the
   * dragged one as they would for a narrower page, those to its left too, so its edge moves
   * less than its width does: the width is worked toward the pointer over a few passes,
   * each by how far the last one moved the edge per px. The last column's edge is held by
   * the page's and hardly moves at all, so its width follows the pointer instead.
   */
  private _follow(edgeX: number): void {
    const drag = this._drag;
    let rate = 1;

    for (let pass = 0; pass < 4; pass++) {
      const edge = drag.th.getBoundingClientRect().right;
      const width = this._dragWidth(drag.width + (edgeX - edge) / rate);
      const change = width - drag.width;

      if (!change) {
        return;
      }

      this._resizeDragged(width);
      rate = Math.min(1, (drag.th.getBoundingClientRect().right - edge) / change);

      if (rate < 0.1) {
        this._resizeDragged(this._dragWidth(drag.startWidth + edgeX - drag.startEdge));

        return;
      }
    }
  }

  private _dragWidth(width: number): number {
    return Math.max(MIN_WIDTH, Math.round(width));
  }

  private _resizeDragged(width: number): void {
    this._drag.width = width;
    this._drag.th.style.width = `${width}px`;
    this._drag.th.style.minWidth = `${width}px`;
  }

  private _pointerUp(): void {
    const drag = this._drag;

    if (!drag) {
      return;
    }

    this._drag = null;
    drag.guide.remove();
    drag.th.classList.remove('fs-list-col-resizing');
    document.documentElement.classList.remove('fs-list-column-resizing');
    // The click that follows this press is dispatched before any timer runs
    setTimeout(() => this._suppressClick = false);

    if (drag.width !== drag.startWidth) {
      this._zone.run(() => drag.column.resizedWidth.set(drag.width));
      this._save();
    } else {
      // A press that didn't move leaves the column as it was
      this._zone.run(() => drag.column.resizedWidth.set(drag.previous));
    }

    this._apply();
  }

  /** A double-click on the handle gives the column back its own width */
  private _doubleClick(event: MouseEvent, th: HTMLTableCellElement, column: Column): void {
    if (!this._onHandle(event, th)) {
      return;
    }

    this._zone.run(() => column.resizedWidth.set(null));
    this._save();
    this._apply();
  }

  private _click(event: Event): void {
    if (this._suppressClick) {
      event.stopImmediatePropagation();
      event.preventDefault();
      this._suppressClick = false;
    }
  }

  /** A line down the whole table at the edge being dragged */
  private _showGuide(table: HTMLTableElement): HTMLElement {
    const guide = document.createElement('div');
    guide.className = 'fs-list-resize-guide';
    table.parentElement.classList.add('fs-list-resizing');
    table.parentElement.appendChild(guide);

    return guide;
  }

  private _moveGuide(): void {
    const { th, guide } = this._drag;
    const container = guide.parentElement;
    const left = th.getBoundingClientRect().right
      - container.getBoundingClientRect().left
      + container.scrollLeft;

    // The edge's last 2px, where the line under the pointer was, so it doesn't jump on press
    guide.style.left = `${left - 2}px`;
  }

  // ---------------------------------------------------------------------------------------
  // Storage
  // ---------------------------------------------------------------------------------------

  private _save(): void {
    const store = this._store.get(STORE_KEY) || {};
    const widths = this._widths();

    if (Object.keys(widths).length) {
      store[this._key] = widths;
    } else {
      delete store[this._key];
    }

    this._store.set(STORE_KEY, store);
    this._zone.run(() => this._changes$.next());
  }

  private _widths(): ListWidths {
    return (this._columns?.sets ?? []).reduce<ListWidths>((acc, set) => {
      const sized = set.columns
        .filter((column) => column.name && column.resizedWidth() !== null);

      if (sized.length) {
        acc[this._setKey(set)] = sized.reduce((widths, column) => {
          return { ...widths, [column.name]: column.resizedWidth() };
        }, {});
      }

      return acc;
    }, {});
  }

  /**
   * The widths saved for this list. A list that has gained or lost a column since keeps
   * them: failing its own key, it takes those of the list in the same place that shares
   * most of its columns, as long as that is more than half of them, so another list on
   * the same page never does.
   */
  private _savedWidths(names: string[]): ListWidths {
    const store = this._store.get(STORE_KEY) || {};

    if (store[this._key] || this._name) {
      return store[this._key] || {};
    }

    const scope = `${this._scope()}|`;
    const best = Object.keys(store)
      .filter((key) => key.startsWith(scope))
      .map((key) => ({
        key,
        shared: key.slice(scope.length).split(',').filter((name) => names.includes(name)).length,
      }))
      .sort((a, b) => b.shared - a.shared)[0];

    return best && best.shared * 2 > names.length ? store[best.key] : {};
  }

  /**
   * A list given a name is known by it. Otherwise by where it is and which columns it has:
   * a page's path, so two pages' lists don't share widths, and its column names, so two
   * lists on one page don't either. A dialog or drawer can open over any page, so a list in
   * one is known by its column names alone and keeps its widths wherever it opens.
   */
  private _listKey(names: string[]): string {
    return this._name || `${this._scope()}|${names.join(',')}`;
  }

  private _scope(): string {
    return this._inDialog ? 'dialog' : getNormalizedPath(this._location);
  }

  /** The base set's column names, sorted so moving a column around keeps the key */
  private _columnNames(): string[] {
    return this._columns.columns
      .map((column) => column.name)
      .filter((name) => !!name)
      .sort();
  }

  private _setKey(set: ColumnSet): string {
    return set.isBase ? 'base' : String(set.maxWidth);
  }

}
