export const reminders = {
  title: "Mga paalala",
  request: {
    title: "Gusto mo ba ng paalala bago ang araw ng bayaran?",
    message: "Itatanong ng phone mo kung puwedeng magpadala ng abiso ang ListBud. Piliin ang Allow o Payagan.",
    allow: "I-on ang mga paalala",
    later: "Huwag muna",
  },
  notification: {
    noAmount: "Ilagay ang halaga kapag dumating na ang bill.",
    today: "Ngayon ang bayaran ng {{bills}} bill",
    tomorrow: "Bukas ang bayaran ng {{bills}} bill",
    ahead: "{{days}} araw na lang bago ang bayaran ng {{bills}} bill",
  },
  empty: {
    none: "Dito lalabas ang mga paalala para sa mga bill mo.",
    action: "Magdagdag ng bill",
  },
} as const;
