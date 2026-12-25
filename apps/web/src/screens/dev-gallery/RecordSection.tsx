import { addDays, type Centavos } from "@listbud/domain";
import {
  AskField,
  BillRow,
  BudgetBar,
  Card,
  CategoryBars,
  DayGroup,
  ExpenseRow,
  GroupedList,
  ListCard,
  ListGroup,
  MonthPicker,
  NextDueCard,
  StepChart,
  TrendChart,
} from "@listbud/ui";
import { useState } from "react";
import { Section } from "./Section";

const TODAY = "2026-12-25";
const noop = () => undefined;
const groceries = { icon: "shopping-basket", name: "Groceries" } as const;
const amounts: readonly Centavos[] = [0, 21_350_00, 18_980_50, 24_105_75, 19_670_00, 18_420_00];
const months = amounts.map((amount, index) => ({ month: `2026-${String(index + 7).padStart(2, "0")}`, amount }));

export function RecordSection() {
  const [month, setMonth] = useState("2026-12");
  const bill = { kind: "bill", name: "Meralco", today: TODAY, amount: 2_450_75, paid: 0, moreOverdue: 0 } as const;
  return (
    <>
      <Section title="Next due card">
        <NextDueCard
          {...bill}
          name="Converge"
          dueOn="2026-12-20"
          status="overdue"
          amount={1_699_00}
          moreOverdue={2}
          onPay={noop}
        />
        <NextDueCard {...bill} dueOn="2026-12-28" status="due-soon" paid={1_950_75} onPay={noop} />
        <NextDueCard {...bill} dueOn={TODAY} status="due-soon" amount={null} onPay={noop} />
        <NextDueCard {...bill} dueOn="2027-01-20" status="upcoming" />
        <NextDueCard kind="later" dueOn="2027-02-05" />
        <NextDueCard kind="none" hasBills />
        <NextDueCard kind="none" hasBills={false} onAdd={noop} />
      </Section>
      <Section title="Bill and expense rows">
        <ListCard label="Rows">
          <BillRow
            name="Water"
            category={{ icon: "droplet" }}
            dueOn="2026-12-31"
            today={TODAY}
            amount={null}
            status="due-soon"
          />
          <BillRow
            name="School fees"
            category={{ icon: "graduation-cap" }}
            dueOn="2027-01-04"
            today={TODAY}
            amount={4_200_00}
            paid={2_000_00}
            status="upcoming"
            onPress={noop}
          />
          <BillRow
            name="Rent"
            category={{ icon: "house" }}
            dueOn="2026-12-01"
            paidOn="2026-12-01"
            today={TODAY}
            amount={9_500_00}
            paid={9_500_00}
            status="paid"
            onPress={noop}
          />
          <ExpenseRow
            merchant="Bayan Public Market"
            category={groceries}
            date={{ spentOn: addDays(TODAY, -1), today: TODAY }}
            amount={1_284_50}
            onPress={noop}
          />
          <ExpenseRow merchant="" category={groceries} date={{ spentOn: "2026-12-10", today: TODAY }} amount={95_00} />
        </ListCard>
      </Section>
      <Section title="Grouped list">
        <GroupedList>
          <ListGroup title="December">
            <BillRow
              name="Water"
              category={{ icon: "droplet" }}
              dueOn="2026-12-31"
              today={TODAY}
              amount={612_00}
              status="due-soon"
            />
          </ListGroup>
          <ListGroup title="January 2027">
            <BillRow
              name="Rent"
              category={{ icon: "house" }}
              dueOn="2027-01-05"
              today={TODAY}
              amount={9_500_00}
              status="upcoming"
            />
          </ListGroup>
        </GroupedList>
      </Section>
      <Section title="Day groups">
        <GroupedList>
          <DayGroup date={TODAY} today={TODAY} total={1_379_50}>
            <ExpenseRow merchant="Bayan Public Market" category={groceries} amount={1_284_50} onPress={noop} />
            <ExpenseRow merchant="" category={groceries} amount={95_00} onPress={noop} />
          </DayGroup>
          <DayGroup date="2026-12-10" today={TODAY} total={95_00}>
            <ExpenseRow merchant="Suki Supermarket" category={groceries} amount={95_00} onPress={noop} />
          </DayGroup>
        </GroupedList>
      </Section>
      <Section title="Step chart">
        <Card>
          <StepChart months={months} currentMonth="2026-12" onSelect={noop} />
        </Card>
      </Section>
      <Section title="Month picker">
        <MonthPicker
          month={month}
          months={["2026-12", "2026-11", "2026-10"]}
          titleOf={(value) => `Month ${value}`}
          onChange={setMonth}
        />
      </Section>
      <Section title="Category bars">
        <CategoryBars
          label="Category bars"
          rows={[
            { id: "a", category: groceries, amount: 9_500_00, share: 0.52 },
            { id: "b", category: { icon: "wrench", name: "Home supplies and repairs" }, amount: 2_450_75, share: 0.13 },
            { id: "c", category: { icon: "bus", name: "Transport" }, amount: 60_00, share: 0.004 },
          ]}
          smaller={{ amount: 95_00, share: 0.006 }}
          onSelect={noop}
        />
      </Section>
      <Section title="Budget bars">
        <ListCard label="Budget bars">
          <BudgetBar name="All spending" spent={18_420_00} limit={30_000_00} left={11_580_00} over={0} state="normal" />
          <BudgetBar
            name="Groceries"
            spent={5_360_00}
            limit={6_000_00}
            left={640_00}
            over={0}
            state="near"
            onPress={noop}
          />
          <BudgetBar
            name="Home supplies and repairs"
            spent={1_320_00}
            limit={1_000_00}
            left={0}
            over={320_00}
            state="over"
            onPress={noop}
          />
        </ListCard>
      </Section>
      <Section title="Trend chart">
        <Card>
          <TrendChart
            label="Trend chart"
            unit="kWh"
            points={[168, 181, 0, 175.5, 190, 214].map((value, index) => ({
              id: String(index),
              label: `W${index + 1}`,
              value,
            }))}
          />
        </Card>
      </Section>
      <Section title="Ask field">
        <AskField example="What's overdue?" onPress={noop} />
      </Section>
    </>
  );
}
