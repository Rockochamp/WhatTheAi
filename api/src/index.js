// The Worker. Everything it does is in app.js, which also runs in the tests.
import { handle } from "./app.js";

export default {
  fetch: (request, env) => handle(request, env),
};
