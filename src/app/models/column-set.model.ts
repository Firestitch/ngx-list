import { Column } from './column.model';


/**
 * One complete set of columns.
 *
 * A list always has a base set (`maxWidth === null`, the desktop markup) and zero or more
 * breakpoint sets declared inside `<fs-list-breakpoint [maxWidth]="n">`. Exactly one set is
 * active at a time; the active set's `rendered` array is what `<thead>`/`<tbody>`/`<tfoot>`
 * iterate.
 *
 * Every set owns its own `Column` instances, so per-set colspan flags, templates and titles
 * can never leak across sets.
 */
export class ColumnSet {

  public readonly columns: Column[] = [];

  /**
   * `columns` filtered by the person's own visibility choice (customize dialog). Width
   * plays no part, so this stays put while the list resizes.
   */
  public visible: Column[] = [];

  /** `visible` filtered by each column's `hideAt` / `showAt` -- what the three bands iterate. */
  public rendered: Column[] = [];

  public hasHeader = false;
  public hasFooter = false;

  /**
   * Structural cell overrides. `null` means "inherit whatever the list is configured to do";
   * `false` suppresses that structural cell while this set is active. Only ever set from
   * `<fs-list-breakpoint>` inputs -- the base set always inherits.
   */
  public selection: boolean | null = null;
  public rowActions: boolean | null = null;
  public reorder: boolean | null = null;

  /**
   * @param maxWidth Upper bound in px this set applies at (inclusive). `null` for the base set.
   */
  constructor(
    public readonly maxWidth: number | null,
  ) {}

  public get isBase(): boolean {
    return this.maxWidth === null;
  }

  /**
   * Whether this set applies at `activeWidth`, the narrowest threshold the list is at or
   * below (null when wider than all). The base set applies everywhere, so with the sets
   * ordered narrowest first and base last, the first set that applies is the one to use.
   */
  public appliesAt(activeWidth: number | null): boolean {
    return this.isBase || (activeWidth !== null && activeWidth <= this.maxWidth);
  }

  /** The media query this set activates at, or null for the base set. */
  public get media(): string | null {
    return this.maxWidth === null
      ? null
      : `(max-width: ${this.maxWidth}px)`;
  }

  /**
   * Resolve everything that depends only on the declared columns, not on visibility or
   * width. Called once, when the set is built.
   */
  public resolve(): void {
    resolveColspans(this.columns);

    // Width-blind until the controller applies the active width right after.
    this.update(null);
  }

  /**
   * Refresh `visible`, `rendered` and the header/footer flags. Called whenever column
   * visibility or the width changes.
   *
   * The flags follow what renders, not what is declared: once a narrow list is down to a
   * compact cell with no title, the titled columns it dropped must not keep an empty
   * header row alive.
   */
  public update(activeWidth: number | null): void {
    this.visible = this.columns.filter((column) => column.visible);
    this.rendered = this.visible.filter((column) => column.renderedAt(activeWidth));

    this.hasHeader = this.rendered
      .some((column) => !!column.headerTemplate || !!column.title);
    this.hasFooter = this.rendered
      .some((column) => !!column.footerTemplate);
  }

}

const COLSPAN_SLOTS: { config: string; flag: string }[] = [
  { config: 'headerConfigs', flag: 'headerColspanned' },
  { config: 'groupHeaderConfigs', flag: 'groupHeaderColspanned' },
  { config: 'groupFooterConfigs', flag: 'groupFooterColspanned' },
  { config: 'cellConfigs', flag: 'cellColspanned' },
  { config: 'footerConfigs', flag: 'footerColspanned' },
];

/**
 * Mark which columns are spanned over by an earlier column's `colspan`.
 *
 * Resolved over the full declared column list (not the visible subset), which is the
 * behaviour the single-set implementation has always had. Every flag is reset first so
 * the pass is idempotent and a set can be re-resolved safely.
 */
export function resolveColspans(columns: Column[]): void {
  COLSPAN_SLOTS.forEach(({ config, flag }) => {
    columns.forEach((column) => {
      column[flag] = false;
    });

    columns.forEach((column, index) => {
      const colspan = column[config]?.colspan;

      if (colspan === undefined || colspan === null) {
        return;
      }

      const spanTo = Math.min(index + Number(colspan), columns.length);

      if (!Number.isFinite(spanTo)) {
        return;
      }

      for (let i = index + 1; i < spanTo; i++) {
        columns[i][flag] = true;
      }
    });
  });
}
