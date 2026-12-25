export const bills = {
  title: "Bills",
  status: {
    paid: "Bayad na",
    upcoming: "Paparating",
    "due-soon": "Malapit na",
    overdue: "Lagpas na",
  },
  amount: {
    notSet: "Wala pang halaga",
    left: "{{amount}} pa ang kulang",
  },
  repeat: {
    monthly: "Bawat buwan",
    weekly: "Bawat linggo",
    quarterly: "Bawat 3 buwan",
    yearly: "Bawat taon",
    once: "Isang beses lang",
    next: "Susunod: {{dates}}",
  },
  reminder: { before_one: "{{count}} araw bago", before_other: "{{count}} araw bago", onTheDay: "Sa mismong araw" },
  empty: {
    none: "Dito lalabas ang mga bill na idadagdag mo, una ang pinakamalapit.",
    action: "Magdagdag ng bill",
    noMatch: "Walang bill na tugma sa filter na ito.",
    noPayments: "Dito lalabas ang mga bayad para sa bill na ito.",
  },
  overdueCount_one: "{{count}} lagpas na",
  overdueCount_other: "{{count}} lagpas na",
  form: { titleNew: "Magdagdag ng bill" },
  paidOn: "Binayaran noong {{date}}",
  pay: { action: "Itala ang bayad" },
} as const;
