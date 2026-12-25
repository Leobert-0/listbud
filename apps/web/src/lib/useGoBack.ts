import { useNavigate, useRouter } from "@tanstack/react-router";

/** One screen back. A screen that was opened by a link or a notification has nothing behind it, so it goes Home. */
export function useGoBack(): () => void {
  const router = useRouter();
  const navigate = useNavigate();
  return () => {
    if (router.history.canGoBack()) router.history.back();
    else void navigate({ to: "/", replace: true });
  };
}
