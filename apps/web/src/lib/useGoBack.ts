import { useNavigate, useRouter } from "@tanstack/react-router";

type Options = { /** After a save there is nothing to lose, so the form does not ask. */ saved?: boolean };

/** One screen back. A screen that was opened by a link or a notification has nothing behind it, so it goes Home. */
export function useGoBack(): (options?: Options) => void {
  const router = useRouter();
  const navigate = useNavigate();
  return ({ saved = false } = {}) => {
    if (router.history.canGoBack()) router.history.back({ ignoreBlocker: saved });
    else void navigate({ to: "/", replace: true, ignoreBlocker: saved });
  };
}
