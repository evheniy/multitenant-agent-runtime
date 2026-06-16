export type RunMode = 'stub';

/** A single tenant run (stubbed for the foundation step). */
export type Run = {
  tenantId: string;
  runId: string;
  status: string;
  mode: RunMode;
};

/** The list of runs for a tenant. */
export type RunList = {
  tenantId: string;
  runs: Run[];
  mode: RunMode;
};

/**
 * The shape every handler returns: a Vyriy route result. `headers` and
 * `statusCode` are optional because the `@vyriy/handler` `api()` wrapper adds
 * default headers (including `content-type`) and a `200` status.
 */
export type HandlerResult = {
  body: string;
  headers?: Record<string, string>;
  statusCode?: number;
};

/** List the runs for a tenant. */
export type ListTenantRuns = (tenantId: string) => Promise<HandlerResult>;

/** Create a run for a tenant. */
export type CreateTenantRun = (tenantId: string) => Promise<HandlerResult>;

/** Get a single run for a tenant. */
export type GetTenantRun = (tenantId: string, runId: string) => Promise<HandlerResult>;

/** Serve the OpenAPI document for the tenant/run endpoints. */
export type OpenApiDocument = () => Promise<HandlerResult>;

/** Serve the HTML page that renders the OpenAPI document with Scalar. */
export type ScalarPage = () => Promise<HandlerResult>;
