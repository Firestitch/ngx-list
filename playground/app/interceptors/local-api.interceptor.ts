import {
  HttpErrorResponse,
  HttpEvent,
  HttpInterceptor,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';

import { FsApiConfig, makeInterceptorFactory } from '@firestitch/api';

import { Observable, of, throwError } from 'rxjs';
import { delay } from 'rxjs/operators';

import { DUMMY_ROWS, DummyRow } from './dummy-rows';


// A short wait, so the lists show their loading state the way they do against a real server
const RESPONSE_DELAY = 250;

// The exact-match filters the endpoint understands; any other filter a list sends is ignored
const FILTER_FIELDS: (keyof DummyRow)[] = ['status', 'priority', 'groupIndex', 'active'];

// The fields the keyword filter searches
const KEYWORD_FIELDS: (keyof DummyRow)[] = ['name', 'email', 'guid'];

export interface DummyResponse {
  objects: DummyRow[];
  paging: {
    records: number;
    limit: number;
    offset: number;
    page: number;
    pages: number;
  };
}

/**
 * The playground's whole backend: it answers `dummy` in the browser from DUMMY_ROWS, so no
 * example depends on a server being up. It is registered as a pre-response interceptor, the
 * last step before the network, so FsApi still unwraps the `{ code, data }` envelope exactly
 * as it does for a real response.
 */
export class LocalApiInterceptor implements HttpInterceptor {

  constructor(
    private _config: FsApiConfig,
  ) {
  }

  public intercept(req: HttpRequest<any>): Observable<HttpEvent<any>> {
    if (req.url !== 'dummy') {
      return throwError(() => new HttpErrorResponse({
        status: 404,
        statusText: 'Not Found',
        url: req.url,
      }));
    }

    const body = { code: 200, status: 'success', data: this._dummy(this._config.query) };

    return of(new HttpResponse({ status: 200, url: req.url, body }))
      .pipe(delay(RESPONSE_DELAY));
  }

  // `count` is the playground's own param: how many of the rows this example's dataset holds
  private _dummy(query: Record<string, any>): DummyResponse {
    const dataset = DUMMY_ROWS.slice(0, query.count ?? DUMMY_ROWS.length);
    const rows = this._sort(this._filter(dataset, query), query.order);

    return this._page(rows, query);
  }

  private _filter(rows: DummyRow[], query: Record<string, any>): DummyRow[] {
    const keyword = String(query.keyword ?? '').trim().toLowerCase();

    return rows
      .filter((row) => !keyword || KEYWORD_FIELDS
        .some((field) => String(row[field]).toLowerCase().includes(keyword)))
      .filter((row) => FILTER_FIELDS
        .every((field) => this._matches(row[field], query[field])));
  }

  // A filter takes one value, an array, or a comma-separated list; an empty one matches every row
  private _matches(value: unknown, filter: unknown): boolean {
    if (filter === undefined || filter === null || filter === '') {
      return true;
    }

    const allowed = Array.isArray(filter) ? filter : String(filter).split(',');

    return allowed.some((item) => String(item) === String(value));
  }

  // `order` arrives as `field,direction`, e.g. `name,asc`
  private _sort(rows: DummyRow[], order: string): DummyRow[] {
    const [field, direction] = String(order ?? '').split(',');

    if (!field) {
      return rows;
    }

    const sign = direction === 'desc' ? -1 : 1;

    return [...rows].sort((a, b) => sign * this._compare(a[field], b[field]));
  }

  // A missing value sorts below every other, so it comes first ascending and last descending
  private _compare(a: any, b: any): number {
    if (a === b) {
      return 0;
    }

    if (a === null || a === undefined) {
      return -1;
    }

    if (b === null || b === undefined) {
      return 1;
    }

    return typeof a === 'string' ? a.localeCompare(b) : (a < b ? -1 : 1);
  }

  // The page strategy sends page + limit, the offset strategy offset + limit; no limit means
  // every row on one page
  private _page(rows: DummyRow[], query: Record<string, any>): DummyResponse {
    const limit = Number(query.limit) || rows.length || 1;
    const offset = query.offset !== undefined
      ? Number(query.offset)
      : (Number(query.page || 1) - 1) * limit;

    return {
      objects: rows.slice(offset, offset + limit),
      paging: {
        records: rows.length,
        limit,
        offset,
        page: Math.floor(offset / limit) + 1,
        pages: Math.ceil(rows.length / limit),
      },
    };
  }
}

export const LocalApiInterceptorFactory = makeInterceptorFactory(LocalApiInterceptor);
