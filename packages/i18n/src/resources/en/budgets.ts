export const budgets = {
  title: "Budgets",
  all: "All spending",
  add: "Add a budget",
  choose: "What is the budget for?",
  use: {
    left: "<amount/> left",
    over: "<amount/> over",
    spent: "<spent/> of <limit/>",
  },
  form: {
    amount: "Limit for a month",
    from: "From {{month}} on, until you change it.",
    save: "Save budget",
    remove: "Remove budget",
    removeHelp: "It goes from every month. Your bills and expenses stay.",
  },
  done: { saved: "Budget saved", removed: "Budget removed" },
  empty: {
    viewer: "There is no budget for {{month}}.",
    none: "Set a limit for a category, and see here how much of it is left.",
    action: "Set a budget",
  },
} as const;
