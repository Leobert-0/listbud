export const reports = {
  title: "Reports",
  byCategory: "By category",
  smaller: "Smaller categories",
  share: { percent: "{{percent}}%", small: "Under 1%" },
  category: {
    spent: "spent in {{month}}",
    spentSoFar: "spent so far in {{month}}",
    records: "Records in {{month}}",
  },
  trend: {
    title: "{{count}} months up to {{month}}",
    choose: "How many months",
    months: "{{count}} months",
  },
  usage: {
    title: "{{quantity}} {{unit}} on the {{month}} bill",
    perUnit: "<amount/> per {{unit}}",
    used: "Usage in {{unit}}",
    price: "Price per {{unit}}",
  },
  empty: {
    month: "No payments or expenses in {{month}}.",
    none: "Reports appear once this month has a payment or an expense.",
    action: "Add an expense",
  },
} as const;
