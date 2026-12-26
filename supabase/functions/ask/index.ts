import { withSupabase } from "@supabase/server";
import { handleAsk } from "./handleAsk.ts";
import { openModel } from "./provider.ts";

const askModel = openModel((name) => Deno.env.get(name));

/** Deno runs this file, and nothing else imports it. Only somebody who is signed in gets past withSupabase. */
export default {
  fetch: withSupabase({ auth: "user" }, (request, { supabase }) =>
    handleAsk(request, {
      askModel,
      async mayAsk() {
        const { data, error } = await supabase.rpc("use_ask_quota");
        if (error) throw error;
        return data === true;
      },
      // biome-ignore lint/suspicious/noConsole: the log of the function. The status and the time, never what was asked.
      log: (facts) => console.log(JSON.stringify(facts)),
    }),
  ),
};
