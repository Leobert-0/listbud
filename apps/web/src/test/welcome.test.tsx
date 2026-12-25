import { initI18n } from "@listbud/i18n";
import { act, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp } from "./openApp";

beforeEach(async () => {
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", signedIn: false });
  usePreferences.setState({ started: false, language: "en" });
  await initI18n("en");
});

describe("the first launch", () => {
  it("opens Welcome from any address, and only until there is a household", async () => {
    const { path } = openApp("/bills");
    await screen.findByRole("link", { name: "Start on this device" });
    expect(path()).toBe("/welcome");
  });

  it("does not show Welcome again afterwards", async () => {
    usePreferences.setState({ started: true });
    const { path } = openApp("/welcome");
    await screen.findByRole("navigation", { name: "Main" });
    expect(path()).toBe("/");
  });

  it("creates a household on this device and opens Home with its name", async () => {
    const { user } = openApp("/welcome");
    await user.click(await screen.findByRole("link", { name: "Start on this device" }));
    await user.click(await screen.findByRole("button", { name: /^Create a household/ }));
    await user.click(await screen.findByRole("button", { name: "Create household" }));
    expect(await screen.findAllByText("Enter a name")).toHaveLength(2);

    await user.type(screen.getByLabelText("Household name"), "Cruz household");
    await user.type(screen.getByLabelText("Your name"), "Ana");
    await user.click(screen.getByRole("button", { name: "Create household" }));
    await screen.findByRole("heading", { name: "Cruz household" });
    await screen.findByRole("link", { name: "Settings, Ana" });
    expect(usePreferences.getState().started).toBe(true);
  });
});

describe("signing in", () => {
  it("checks the address, then opens the sample household", async () => {
    const { user, path } = openApp("/sign-in");
    await user.type(await screen.findByLabelText("Email"), "ana");
    await user.type(screen.getByLabelText("Password"), "x");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await screen.findByText(/^Enter an email address/);
    expect(path()).toBe("/sign-in");

    await user.type(screen.getByLabelText("Email"), "@example.com");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await screen.findByRole("heading", { name: "Reyes household" });
  });

  it("asks for a longer password on a new account, then for a household", async () => {
    const { user, path } = openApp("/sign-in?form=create");
    await user.type(await screen.findByLabelText("Email"), "ana@example.com");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.click(screen.getByRole("button", { name: "Create an account" }));
    await screen.findByText("Use at least 8 characters");
    await user.type(screen.getByLabelText("Password"), "-but-longer");
    await user.click(screen.getByRole("button", { name: "Create an account" }));
    await screen.findByRole("heading", { name: "Set up your household" });
    expect(path()).toBe("/welcome/household");
  });

  it("offers only the device while there is no connection", async () => {
    const { network } = openApp("/sign-in");
    await screen.findByLabelText("Email");
    act(() => network.set({ connected: false, connection: "none" }));
    expect(screen.queryByLabelText("Email")).toBeNull();
    screen.getByText("You need a connection to sign in.");
    screen.getByRole("link", { name: "Continue without an account" });
  });
});

describe("joining with a code", () => {
  it("asks for an account first, then takes the code in small letters", async () => {
    const { user } = openApp("/welcome/household?step=join");
    await user.click(await screen.findByRole("link", { name: "Sign in" }));
    await user.type(await screen.findByLabelText("Email"), "marco@example.com");
    await user.type(screen.getByLabelText("Password"), "secret-enough");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await user.type(await screen.findByLabelText("Invite code"), "ab12");
    await user.type(screen.getByLabelText("Your name"), "Marco");
    await user.click(screen.getByRole("button", { name: "Join household" }));
    await screen.findByText("Enter the 10 letters and numbers of the code");
    await user.type(screen.getByLabelText("Invite code"), "c d34e5");
    await user.click(screen.getByRole("button", { name: "Join household" }));
    await waitFor(() => screen.getByRole("link", { name: "Settings, Marco" }));
  });
});
