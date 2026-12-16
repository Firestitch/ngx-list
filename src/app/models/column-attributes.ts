import { Observable } from 'rxjs';

import { ColumnAsyncAttribute } from './column-async-attribute';

export class ColumnAttributes {

  private _title: string;
  private _tooltip: string;
  private _name: string;
  private _customizable = true;
  private _resizable = true;
  private _sortable: boolean;
  private _sortableDefault: boolean;
  private _direction$ = new ColumnAsyncAttribute(null);
  private _align: string;
  private _width: string;
  private _className: string | string[];
  private _visible$ = new ColumnAsyncAttribute(true);
  private _hideAt: number | null = null;
  private _showAt: number | null = null;

  constructor(attrs: { [key: string]: any } = {}) {
    this._init(attrs);
  }

  // title
  public set title(value: string) {
    this._title = value;
  }

  public get title(): string {
    return this._title;
  }

  // tooltip: shown when the column heading is hovered
  public set tooltip(value: string) {
    this._tooltip = value;
  }

  public get tooltip(): string {
    return this._tooltip;
  }

  // name
  public set name(value: string) {
    this._name = value;
  }

  public get name(): string {
    return this._name;
  }

  // customize
  public set customizable(value: boolean) {
    this._customizable = value;
  }

  public get customizable(): boolean {
    return this._customizable;
  }

  // resizable: whether a list that resizes lets this column be dragged wider or narrower
  public set resizable(value: boolean) {
    this._resizable = value;
  }

  public get resizable(): boolean {
    return this._resizable;
  }

  // sortable
  public set sortable(value: boolean) {
    this._sortable = value;
  }

  public get sortable(): boolean {
    return this._sortable;
  }

  // sortableDefault
  public set sortableDefault(value: boolean) {
    this._sortableDefault = value;

    if (this.sortableDefault) {
      this.sortable = true;
    }
  }

  public get sortableDefault(): boolean {
    return this._sortableDefault;
  }

  // direction
  public set direction(value: 'asc' | 'desc') {
    this.sortable = true;
    
    this._direction$.next(value);
  }

  public get direction(): 'asc' | 'desc' {
    return this._direction$.value;
  }

  public get direction$(): Observable<'asc' | 'desc'> {
    return this._direction$.asObservable();
  }

  // align
  public set align(value: string) {
    this._align = value;
  }

  public get align(): string {
    return this._align;
  }

  // width
  public set width(value: string) {
    this._width = value;
  }

  public get width(): string {
    return this._width;
  }

  // className
  public set className(value: string | string[]) {
    this._className = value;
  }

  public get className(): string | string[] {
    return this._className;
  }

  // visibility
  public set visible(value: boolean) {
    this._visible$.next(value);
  }

  public get visible(): boolean {
    return this._visible$.getValue();
  }

  public get visible$(): Observable<boolean> {
    return this._visible$.asObservable();
  }

  // hideAt: px width at and below which the column drops out, or null
  public set hideAt(value: number | null) {
    this._hideAt = value;
  }

  public get hideAt(): number | null {
    return this._hideAt;
  }

  // showAt: px width above which the column drops out, or null
  public set showAt(value: number | null) {
    this._showAt = value;
  }

  public get showAt(): number | null {
    return this._showAt;
  }

  private _init(attrs: { [key: string]: any }) {
    Object.keys(attrs)
      .forEach((key) => {
        switch (key) {
          case 'title': { this.title = attrs[key]; } break;
          case 'tooltip': { this.tooltip = attrs[key]; } break;
          case 'name': { this.name = attrs[key]; } break;
          case 'align': { this.align = attrs[key]; } break;
          case 'direction': { this.direction = attrs[key]; } break;
          case 'sortable': { this.sortable = attrs[key]; } break;
          case 'show': { this.visible = attrs[key]; } break;
          case 'visible': { this.visible = attrs[key]; } break;
        }
      });
  }
}
