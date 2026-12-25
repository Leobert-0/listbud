export const bills = {
  title: "Bills",
  status: {
    paid: "Paid",
    upcoming: "Upcoming",
    "due-soon": "Due soon",
    overdue: "Overdue",
  },
  amount: {
    notSet: "Not set yet",
    left: "{{amount}} left",
  },
  repeat: {
    monthly: "Every month",
    weekly: "Every week",
    quarterly: "Every 3 months",
    yearly: "Every year",
    once: "Just once",
    next: "Next: {{dates}}",
  },
  reminder: { before_one: "{{count}} day before", before_other: "{{count}} days before", onTheDay: "On the day" },
  empty: {
    none: "Bills you add will show here, soonest first.",
    action: "Add a bill",
    noMatch: "No bills match this filter.",
    noPayments: "Payments for this bill will show here.",
  },
  overdueCount_one: "{{count}} overdue",
  overdueCount_other: "{{count}} overdue",
  form: { titleNew: "Add a bill" },
  paidOn: "Paid {{date}}",
  pay: { action: "Record payment" },
} as const;
