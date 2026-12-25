export const budgets = {
  title: "Budget",
  all: "Lahat ng gastos",
  add: "Magdagdag ng budget",
  choose: "Para saan ang budget?",
  use: {
    left: "<amount/> ang natitira",
    over: "<amount/> ang sobra",
    spent: "<spent/> sa <limit/>",
  },
  form: {
    amount: "Limit sa isang buwan",
    from: "Mula {{month}}, hanggang palitan mo.",
    save: "I-save ang budget",
    remove: "Alisin ang budget",
    removeHelp: "Mawawala ito sa lahat ng buwan. Mananatili ang mga bill at gastos.",
  },
  done: { saved: "Na-save ang budget", removed: "Naalis ang budget" },
  empty: {
    viewer: "Walang budget para sa {{month}}.",
    none: "Maglagay ng limit sa isang kategorya, at makikita rito kung magkano pa ang natitira.",
    action: "Maglagay ng budget",
  },
} as const;
