import type { components } from "./schema";

type InvalidValue = components["schemas"]["ValidationError"];

const API_PREFIX = "/api/v1";
const UNKNOWN_PROBLEM = "Something went wrong. Try again in a moment.";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function get<T>(path: string): Promise<T> {
  const response = await call("GET", path);
  return response.json();
}

/** Creates something and returns what the API says about it. */
export async function create<T>(path: string, body: object): Promise<T> {
  const response = await call("POST", path, body);
  return response.json();
}

export async function send(
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: object,
): Promise<void> {
  await call(method, path, body);
}

async function call(method: string, path: string, body?: object): Promise<Response> {
  const response = await fetch(API_PREFIX + path, {
    method,
    headers: body && { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) {
    throw new ApiError(response.status, await readProblem(response));
  }
  return response;
}

/**
 * The API explains a problem in "detail": in a sentence, or as a list of values it does not
 * accept. Other answers, for example from nginx, do not.
 */
async function readProblem(response: Response): Promise<string> {
  const answer: unknown = await response.json().catch(() => null);
  if (answer && typeof answer === "object" && "detail" in answer) {
    return describeProblem(answer.detail as string | InvalidValue[]);
  }
  return UNKNOWN_PROBLEM;
}

export function describeProblem(detail: string | InvalidValue[]): string {
  if (typeof detail === "string") {
    return detail;
  }
  const field = detail[0]?.loc.findLast((part) => typeof part === "string");
  if (!field) {
    return UNKNOWN_PROBLEM;
  }
  // For example "time_seconds", which people see as the time.
  const name = field.replace(/_(seconds|km)$/, "").replaceAll("_", " ");
  return `The ${name} is not valid. Change it and try again.`;
}
