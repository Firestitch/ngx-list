import { FilterComponent } from '@firestitch/filter';

import { Observable, Subject } from 'rxjs';

import { FsListAction } from '../interfaces/listconfig.interface';


export class ActionsController {

  private _filterRef: FilterComponent;

  private _actions: FsListAction[] = [];
  private _reorderAction: FsListAction;
  private _resetWidthsAction: FsListAction;
  private _doneAction: FsListAction;

  private _destroy$ = new Subject<void>();

  constructor() {}

  public get destroy$(): Observable<void> {
    return this._destroy$.asObservable();
  }

  public get actions(): FsListAction[] {
    return this._actions;
  }

  public get hasActions(): boolean {
    return this._actions.length > 0;
  }

  public setFilterRef(ref: FilterComponent) {
    this._filterRef = ref;
  }

  public setActions(actions: FsListAction[]) {
    this.clearActions();
    this._actions = actions;

    if (this._reorderAction) {
      this._actions.unshift(this._reorderAction);
    }

    if (this._resetWidthsAction) {
      this._actions.push(this._resetWidthsAction);
    }
  }

  /** The list's own "Reset column widths", kept last whatever actions the list is given */
  public addResetWidthsAction(action: FsListAction) {
    this._actions.push(action);
    this._resetWidthsAction = action;
  }

  /** Re-run each action's `show`, for an action whose answer has changed */
  public updateActionsVisibility(): void {
    this._filterRef?.updateActionsVisibility();
  }

  public addReorderAction(action: FsListAction) {
    const actionClickFn = action.click;
    this._actions.unshift(action);

    action.click = () => {
      this._filterRef.updateActions([this._doneAction]);
      this._filterRef.disableFilters();
      actionClickFn(null);
    };

    this._reorderAction = action;
  }

  public addReorderDoneAction(action: FsListAction) {
    this._doneAction = action;
    const actionClickFn = action.click;

    this._doneAction.click = () => {
      this._filterRef.updateActions(this._actions);
      this._filterRef.enableFilters();
      actionClickFn(null);
    };
  }

  public clearActions() {
    this._actions = [];
    this._destroy$.next(null);
  }

  public updateDisabledState(): void {
    this._filterRef.updateDisabledState();
  }
}
