/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as agenda from "../agenda.js";
import type * as auth from "../auth.js";
import type * as gallery from "../gallery.js";
import type * as households from "../households.js";
import type * as http from "../http.js";
import type * as info from "../info.js";
import type * as kas from "../kas.js";
import type * as lib_access from "../lib/access.js";
import type * as lib_idempotency from "../lib/idempotency.js";
import type * as lib_validate from "../lib/validate.js";
import type * as polls from "../polls.js";
import type * as profiles from "../profiles.js";
import type * as settings from "../settings.js";
import type * as waste from "../waste.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  agenda: typeof agenda;
  auth: typeof auth;
  gallery: typeof gallery;
  households: typeof households;
  http: typeof http;
  info: typeof info;
  kas: typeof kas;
  "lib/access": typeof lib_access;
  "lib/idempotency": typeof lib_idempotency;
  "lib/validate": typeof lib_validate;
  polls: typeof polls;
  profiles: typeof profiles;
  settings: typeof settings;
  waste: typeof waste;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
