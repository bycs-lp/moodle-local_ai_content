var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
/**
 * Sends the requests to the REST API of local_ai_content and maps failed responses to errors.
 *
 * @module     local_ai_content/api/client
 * @copyright  2026 ISB Bayern
 * @author     Philipp Memmel
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { COMPONENT } from "../strings";
import Fetch from "@moodle/lms/core/fetch";
class ApiError extends Error {
  /**
   * Create the error.
   *
   * @param status The HTTP status of the response.
   * @param message The error message of the server, the status text if there is none.
   */
  constructor(status, message) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
  static {
    __name(this, "ApiError");
  }
}
const toApiError = /* @__PURE__ */ __name(async (response) => {
  try {
    const problem = await response.json();
    const message = problem.detail ?? problem.message;
    if (message !== void 0 && message !== "") {
      return new ApiError(response.status, message);
    }
  } catch {
  }
  return new ApiError(response.status, response.statusText);
}, "toApiError");
const send = /* @__PURE__ */ __name(async (method, path, { params, body } = {}) => {
  try {
    return await Fetch.request(COMPONENT, path, { method, params, body });
  } catch (error) {
    throw error instanceof Response ? await toApiError(error) : error;
  }
}, "send");
const request = /* @__PURE__ */ __name(async (method, path, options = {}) => {
  const response = await send(method, path, options);
  return response.json();
}, "request");
const ALL_ITEMS_PAGE_SIZE = 500;
const requestAllItems = /* @__PURE__ */ __name(async (path, params = {}) => {
  const items = [];
  for (let page = 1; ; page++) {
    const collection = await request("GET", path, {
      params: { ...params, page: String(page), pagesize: String(ALL_ITEMS_PAGE_SIZE) }
    });
    items.push(...collection.items);
    if (collection.items.length === 0 || page * collection.pagination.pageSize >= collection.pagination.totalItems) {
      return items;
    }
  }
}, "requestAllItems");
export {
  ApiError,
  request,
  requestAllItems,
  send
};
//# sourceMappingURL=client.dev.js.map
