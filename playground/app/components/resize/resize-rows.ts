import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';


export interface ResizeRow {
  id: number;
  name: string;
  email: string;
  website: string;
  company: string;
  city: string;
  status: string;
  amount: number;
}

const FIRST_NAMES = ['Alexandra', 'Benjamin', 'Charlotte', 'Dmitri', 'Evangeline', 'Francisco', 'Gwendolyn', 'Hiroshi'];
const LAST_NAMES = ['Montgomery-Whitfield', 'Okonkwo', 'Vanderberg', 'Castellanos', 'Fitzgerald', 'Nakamura', 'Thibodeaux'];
const COMPANIES = ['Northwind Logistics International', 'Bluebird Analytics', 'Summit Ridge Outdoor Supply Co.', 'Quantum Leaf Media'];
const CITIES = ['San Francisco, California', 'Toronto, Ontario', 'Austin, Texas', 'Vancouver, British Columbia', 'Portland, Oregon'];
const STATUSES = ['Active', 'Pending review', 'Paused', 'Archived'];

/** Long names, emails and URLs, so there is something to push out of the way */
export const RESIZE_ROWS: ResizeRow[] = Array.from({ length: 57 }, (_, index) => {
  const first = FIRST_NAMES[index % FIRST_NAMES.length];
  const last = LAST_NAMES[(index * 3) % LAST_NAMES.length];
  const company = COMPANIES[index % COMPANIES.length];
  const slug = company.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '');

  return {
    id: index + 1,
    name: `${first} ${last}`,
    email: `${first}.${last}`.toLowerCase().concat(`@${slug}.example.com`),
    website: `https://www.${slug}.example.com/campaigns/2026/landing-page-${index + 1}?utm_source=facebook&utm_medium=paid-social&utm_campaign=winter-promo`,
    company,
    city: CITIES[index % CITIES.length],
    status: STATUSES[index % STATUSES.length],
    amount: Math.round(((index * 7919) % 100000) + 250) / 100,
  };
});

/** One page of rows, the way an API answers a list */
export function fetchResizeRows(query: Record<string, any>): Observable<{ data: ResizeRow[]; paging?: any }> {
  const offset = query.offset ?? 0;
  const limit = query.limit ?? RESIZE_ROWS.length;

  return of({
    data: RESIZE_ROWS.slice(offset, offset + limit),
    paging: { records: RESIZE_ROWS.length, offset, limit },
  })
    .pipe(delay(150));
}
