import type { Centavos, Frequency, LocalDate } from "@listbud/domain";
import { changeLanguage, initI18n } from "@listbud/i18n";
import { dueDatesUntil } from "@listbud/ledger";
import {
  AmountField,
  CategoryPicker,
  ChipGroup,
  DataTable,
  DateField,
  DateText,
  Field,
  Input,
  Money,
  RepeatPicker,
} from "@listbud/ui";
import { act, screen, within } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithApp } from "./renderWithApp";

/** These components belong to @listbud/ui. They are tested here, with the real texts and helpers of the app. */

const TODAY = "2026-12-25";

beforeEach(async () => {
  await initI18n("en");
});

describe("Money", () => {
  it.each([
    [245075, "₱2,450.75", "2450 pesos and 75 centavos"],
    [100, "₱1.00", "1 peso"],
    [5, "₱0.05", "5 centavos"],
    [0, "₱0.00", "0 pesos"],
  ])("shows %i as %s and reads it aloud", (amount, shown, spoken) => {
    renderWithApp(<Money amount={amount} />);
    expect(screen.getByText(shown).getAttribute("aria-hidden")).toBe("true");
    expect(screen.getByText(spoken)).toBeTruthy();
  });

  it("reads the whole amount when it shows a short one, in Filipino too", async () => {
    renderWithApp(<Money amount={1842050} short />);
    await act(() => changeLanguage("fil"));
    expect(screen.getByText("₱18.4k")).toBeTruthy();
    expect(screen.getByText("18420 piso at 50 sentimo")).toBeTruthy();
  });
});

describe("DateText", () => {
  it.each([
    ["2026-12-25", "Today"],
    ["2026-12-26", "Tomorrow"],
    ["2026-12-24", "Yesterday"],
    ["2026-12-27", "In 2 days"],
    ["2026-12-31", "In 6 days"],
    ["2027-01-01", "Jan 1, 2027"],
    ["2026-12-20", "Dec 20"],
  ])("shows %s as %s", (date, text) => {
    renderWithApp(<DateText date={date} today={TODAY} />);
    expect(screen.getByText(text)).toBeTruthy();
  });
});

describe("AmountField", () => {
  const setup = (initial: Centavos | null = null) => {
    const onChange = vi.fn<(value: Centavos | null) => void>();
    const view = renderWithApp(<AmountForm initial={initial} onChange={onChange} />);
    return { ...view, onChange, input: screen.getByRole<HTMLInputElement>("textbox", { name: "Amount" }) };
  };

  it("gives centavos while typing, and tidies the text only when the person leaves", async () => {
    const { user, input, onChange } = setup();
    await user.type(input, "2450.5");
    expect(input.value).toBe("2450.5");
    expect(onChange).toHaveBeenLastCalledWith(245050);
    await user.tab();
    expect(input.value).toBe("2,450.50");
  });

  it("does not accept letters, a second point or a third decimal", async () => {
    const { user, input, onChange } = setup();
    await user.type(input, "1a2.3.456");
    expect(input.value).toBe("12.34");
    expect(onChange).toHaveBeenLastCalledWith(1234);
  });

  it("accepts a pasted amount with a peso sign and commas", async () => {
    const { user, input, onChange } = setup();
    await user.click(input);
    await user.paste("₱ 2,450.75");
    expect(onChange).toHaveBeenLastCalledWith(245075);
  });

  it("gives null for an empty field and keeps an unfinished amount", async () => {
    const { user, input, onChange } = setup(1200);
    expect(input.value).toBe("12.00");
    await user.clear(input);
    expect(onChange).toHaveBeenLastCalledWith(null);
    await user.type(input, ".");
    await user.tab();
    expect(input.value).toBe(".");
  });

  it("follows an amount that the form sets", async () => {
    const { user, input } = setup();
    await user.type(input, "12");
    await user.click(screen.getByRole("button", { name: "Pay the balance" }));
    expect(input.value).toBe("500.00");
    await user.click(screen.getByRole("button", { name: "Start again" }));
    expect(input.value).toBe("");
  });
});

describe("DateField", () => {
  it("has chips for today and yesterday, and the picker for the rest", async () => {
    const onChange = vi.fn();
    const { user } = renderWithApp(<DateForm onChange={onChange} />);
    const group = screen.getByRole("group", { name: "Date" });
    expect(within(group).getByRole<HTMLInputElement>("radio", { name: "Today" }).checked).toBe(true);

    await user.click(within(group).getByRole("radio", { name: "Yesterday" }));
    expect(onChange).toHaveBeenLastCalledWith("2026-12-24");

    const picker = within(group).getByLabelText<HTMLInputElement>("Choose a date");
    expect(picker.value).toBe("2026-12-24");
    await user.clear(picker);
    expect(onChange).toHaveBeenCalledTimes(1);
    await user.type(picker, "2026-12-10");
    expect(onChange).toHaveBeenLastCalledWith("2026-12-10");
    expect(onChange).toHaveBeenCalledTimes(2);
    await user.clear(picker);
    await user.tab();
    expect(picker.value).toBe("2026-12-10");
    expect(
      within(group)
        .getAllByRole<HTMLInputElement>("radio")
        .some((chip) => chip.checked),
    ).toBe(false);
  });
});

describe("RepeatPicker", () => {
  it("says what each choice means, also at the end of a month", async () => {
    const { user } = renderWithApp(<RepeatForm firstDueOn="2026-12-31" />);
    expect(screen.getByText("Next: Jan 31, Feb 28, Mar 31")).toBeTruthy();
    await user.click(screen.getByRole("radio", { name: "Every week" }));
    expect(screen.getByText("Next: Jan 7, Jan 14, Jan 21")).toBeTruthy();
    await user.click(screen.getByRole("radio", { name: "Every year" }));
    expect(screen.getByText("Next: Dec 31, 2027, Dec 31, 2028, Dec 31, 2029")).toBeTruthy();
    await user.click(screen.getByRole("radio", { name: "Just once" }));
    expect(screen.queryByText(/^Next/)).toBeNull();
  });
});

describe("CategoryPicker", () => {
  it("offers six chips, finds the others by another word, and then shows the choice as a chip", async () => {
    const { user } = renderWithApp(<CategoryForm />);
    expect(screen.getAllByRole("radio")).toHaveLength(6);
    await user.click(screen.getByRole("button", { name: "All categories" }));
    await user.type(screen.getByRole("textbox", { name: "Search categories" }), "WORD-eight");
    await user.click(screen.getByRole("button", { name: "Category eight" }));
    expect(screen.getAllByRole("radio", { hidden: true })).toHaveLength(6);
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Category eight", hidden: true }).checked).toBe(true);
  });
});

describe("ChipGroup", () => {
  it("gives several choices in the order of the options", async () => {
    const onChange = vi.fn();
    const options = ["a", "b", "c"].map((value) => ({ value, label: value }));
    const { user } = renderWithApp(
      <ChipGroup multiple label="People" options={options} value={["c"]} onChange={onChange} />,
    );
    await user.click(screen.getByRole("checkbox", { name: "a" }));
    expect(onChange).toHaveBeenCalledWith(["a", "c"]);
    await user.click(screen.getByRole("checkbox", { name: "c" }));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });
});

describe("Field", () => {
  it("links the label and the error to the control", () => {
    renderWithApp(
      <Field label="Name" optional error="Enter a name">
        {(control) => <Input {...control} />}
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Name (optional)" });
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(input.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Enter a name");
  });
});

describe("DataTable", () => {
  it("sorts numbers as numbers and opens a row with the keyboard", async () => {
    const onSelect = vi.fn();
    const rows = [
      { id: "a", amount: 900 },
      { id: "b", amount: 10_000 },
      { id: "c", amount: 50 },
    ];
    const { user } = renderWithApp(
      <DataTable
        label="Bills"
        rows={rows}
        rowId={(row) => row.id}
        onSelect={onSelect}
        columns={[
          { id: "name", header: "Name", cell: (row) => row.id },
          { id: "amount", header: "Amount", sortBy: (row) => row.amount, cell: (row) => row.amount },
        ]}
      />,
    );
    const order = () =>
      screen
        .getAllByRole("row")
        .slice(1)
        .map((row) => row.firstChild?.textContent);
    await user.click(screen.getByRole("button", { name: "Amount" }));
    expect(order()).toEqual(["c", "a", "b"]);
    await user.click(screen.getByRole("button", { name: "Amount" }));
    expect(order()).toEqual(["b", "a", "c"]);
    expect(screen.getByRole("columnheader", { name: "Amount" }).getAttribute("aria-sort")).toBe("descending");

    await user.tab();
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}{Enter}");
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(rows[0]);
  });
});

const ids = ["one", "two", "three", "four", "five", "six", "seven", "eight"];
const categories = ids.map((id) => ({
  id,
  name: `Category ${id}`,
  icon: "zap" as const,
  searchWords: [`word-${id}`],
}));

type AmountFormProps = { initial: Centavos | null; onChange: (value: Centavos | null) => void };

function AmountForm({ initial, onChange }: AmountFormProps) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <AmountField
        label="Amount"
        value={value}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
      />
      <button type="button" onClick={() => setValue(50_000)}>
        Pay the balance
      </button>
      <button type="button" onClick={() => setValue(null)}>
        Start again
      </button>
    </>
  );
}

function DateForm({ onChange }: { onChange: (value: LocalDate) => void }) {
  const [value, setValue] = useState<LocalDate>(TODAY);
  const change = (next: LocalDate) => {
    onChange(next);
    setValue(next);
  };
  return <DateField label="Date" value={value} today={TODAY} onChange={change} />;
}

function RepeatForm({ firstDueOn }: { firstDueOn: LocalDate }) {
  const [value, setValue] = useState<Frequency>("monthly");
  const dates = dueDatesUntil({ frequency: value, firstDueOn, lastDueOn: null }, "2030-12-31").slice(1);
  return <RepeatPicker label="Repeat" value={value} onChange={setValue} nextDates={dates} />;
}

function CategoryForm() {
  const [value, setValue] = useState<string | null>(null);
  return <CategoryPicker label="Category" categories={categories} value={value} onChange={setValue} />;
}
