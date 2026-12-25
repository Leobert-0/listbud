import { DomainHelpersProvider } from "@listbud/ui";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { domainHelpers } from "@/lib/domainHelpers";

/** With the real money and date helpers. Call initI18n() first, in a beforeEach. */
export function renderWithApp(element: ReactElement) {
  const user = userEvent.setup();
  return {
    user,
    ...render(element, {
      wrapper: ({ children }) => <DomainHelpersProvider helpers={domainHelpers}>{children}</DomainHelpersProvider>,
    }),
  };
}
