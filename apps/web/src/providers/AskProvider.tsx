import {
  type AnswerWords,
  type AskActor,
  type AskAnswer,
  type AskRecords,
  type AskTurn,
  answerLocally,
  answerRemotely,
  createAskMachine,
  draftLocally,
  workingQuestions,
} from "@listbud/agent";
import { type AppError, type AppErrorCode, type LocalDate, logError, logWarn, track } from "@listbud/domain";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useActorRef, useSelector } from "@xstate/react";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { askDataQuery, loadTurns, readForQuestion, saveTurns, withCategoryNames } from "@/lib/askQueries";
import { useCategoryNames, useCurrentMember, useHousehold } from "@/lib/queries";
import { useOnline } from "@/lib/useOnline";
import { useToday } from "@/lib/useToday";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { useRepositories } from "./DataProvider";
import { useCloud } from "./SyncProvider";

/** At most this many are offered at a time. */
const SUGGESTIONS = 3;

type AskContextValue = { actor: AskActor; isOpen: boolean; setOpen: (open: boolean) => void };
/** What to say when the server gave no answer. Everything else may work the next time. */
const CANNOT: Partial<Record<AppErrorCode, "cannot.device" | "cannot.offline" | "cannot.limit">> = {
  offline: "cannot.offline",
  "limit-reached": "cannot.limit",
  "not-found": "cannot.device",
  // Advice, or something that is not in the records.
  "invalid-data": "cannot.device",
};

const AskContext = createContext<AskContextValue | null>(null);

/** One conversation for the app: in the sheet over any screen, and on M-21. */
export function AskProvider({ children }: { children: ReactNode }) {
  const repositories = useRepositories();
  const [isOpen, setOpen] = useState(false);
  const answer = useLatest(useAnswer());
  const [machine] = useState(() =>
    createAskMachine({
      load: () => loadTurns(repositories),
      answer: (asked, signal) => answer.current(asked, signal),
      save: (turns) =>
        void saveTurns(repositories, turns).then((saved) => {
          if (!saved.ok && saved.error.code !== "not-found") logError("[web/ask.save]", saved.error);
        }),
    }),
  );
  const actor = useActorRef(machine);
  useForgetWithHousehold(actor);
  const value = useMemo(() => ({ actor, isOpen, setOpen }), [actor, isOpen]);
  return <AskContext value={value}>{children}</AskContext>;
}

/** The questions belong to the household that was open. Another one must not show them. */
function useForgetWithHousehold(actor: AskActor): void {
  const householdId = useHousehold().data?.id;
  const last = useRef(householdId);
  useEffect(() => {
    if (!householdId) return; // loading
    if (last.current && last.current !== householdId) actor.send({ type: "CLEAR" });
    last.current = householdId;
  }, [actor, householdId]);
}

/** A session and a preference from a previous build cannot enable a service on their own. */
export function useMayAskOnline(): boolean {
  const { isAvailable, supportsOnlineAsk } = useCloud();
  const isSignedIn = useSession((state) => state.account !== null);
  const onDeviceOnly = usePreferences((state) => state.askOnDeviceOnly);
  return supportsOnlineAsk && isAvailable && isSignedIn && !onDeviceOnly;
}

type Asked = { question: string; earlier: readonly AskTurn[] };

function useAnswer(): (asked: Asked, signal: AbortSignal) => Promise<AskAnswer> {
  const repositories = useRepositories();
  const queryClient = useQueryClient();
  const today = useToday();
  const online = useOnline();
  const { ask: callAsk } = useCloud();
  const mayAskOnline = useMayAskOnline();
  const words = useAnswerWords(today);
  const names = useCategoryNames();
  const role = useCurrentMember()?.role;
  const say = (text: string): AskAnswer => ({ text, records: [], draft: null, suggestions: [] });
  return async ({ question, earlier }, signal) => {
    // Read again for every question. An answer about yesterday's records would be a wrong one.
    const data = await readForQuestion(queryClient, repositories, today);
    const records = withCategoryNames(data, (category) => names(category).name);
    const draft = draftLocally(question, records, words);
    if (draft && role === "viewer") return say(words.t("draft.viewer"));
    const local = answerLocally(question, records, words) ?? draft;
    if (local) {
      track("ask_answered", { brain: "local", intent: local.intent, hasDraft: local.answer.draft !== null });
      return local.answer;
    }
    if (!mayAskOnline) return say(words.t("cannot.device"));
    if (!online) return say(words.t("cannot.offline"));
    const remote = await answerRemotely({ question, earlier }, { records, words, callAsk, signal });
    if (!remote.ok) {
      // The status only. The cause may contain what was asked.
      logWarn(remote.error.context, remote.error.code);
      return say(words.t(CANNOT[remote.error.code] ?? "cannot.failed"));
    }
    const { intent, answer } = remote.data;
    if (answer.draft && role === "viewer") return say(words.t("draft.viewer"));
    track("ask_answered", { brain: "remote", intent, hasDraft: answer.draft !== null });
    return answer;
  };
}

function useAnswerWords(today: LocalDate): AnswerWords {
  const { t } = useTranslation("ask");
  const language = usePreferences((state) => state.language);
  return useMemo(() => ({ t, language, today }), [t, language, today]);
}

/** For a callback that lives longer than one render. */
function useLatest<T>(value: T) {
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  return latest;
}

type Ask = {
  turns: readonly AskTurn[];
  /** Null when nothing is being looked up, or only for a moment. */
  waiting: "looking" | "slow" | null;
  isAnswering: boolean;
  error: AppError | null;
  send: AskActor["send"];
  isOpen: boolean;
  setOpen: (open: boolean) => void;
};

export function useAsk(): Ask {
  const value = useContext(AskContext);
  if (!value) throw new Error("useAsk needs an AskProvider above it");
  const { actor, isOpen, setOpen } = value;
  const turns = useSelector(actor, ({ context }) => context.turns);
  const error = useSelector(actor, ({ context }) => context.error);
  const isAnswering = useSelector(actor, (snapshot) => snapshot.matches("answering"));
  const waiting = useSelector(actor, (snapshot) =>
    snapshot.matches({ answering: "slow" }) ? "slow" : snapshot.matches({ answering: "looking" }) ? "looking" : null,
  );
  return { turns, error, isAnswering, waiting, send: actor.send, isOpen, setOpen };
}

/** What the rows of an answer are made from. Undefined while loading. */
export function useAskRecords(): AskRecords | undefined {
  const today = useToday();
  const names = useCategoryNames();
  const { data } = useQuery(askDataQuery(useRepositories(), today));
  return useMemo(() => data && withCategoryNames(data, (category) => names(category).name), [data, names]);
}

/** Questions that work now, without the one that was just asked. */
export function useSuggestions(records: AskRecords | undefined): string[] {
  const { turns } = useAsk();
  const words = useAnswerWords(useToday());
  const questions = useMemo(() => (records ? workingQuestions(records, words) : []), [records, words]);
  const lastQuestion = turns.findLast(({ role }) => role === "user")?.text;
  return questions.filter((question) => question !== lastQuestion).slice(0, SUGGESTIONS);
}
