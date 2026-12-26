export const reminders = {
  title: "Mga paalala",
  off: "Naka-off ang mga paalala. Makikita mo pa rin dito ang mga bill ayon sa araw ng bayaran.",
  openSettings: "Buksan ang settings",
  coming: "Mga paparating na paalala",
  showAll: "Ipakita ang lahat ng paalala",
  noneComing: "Bayad na ang lahat ng bill na may paalala. Lalabas dito ang mga bago kapag may susunod na bill.",
  today: "Mga paalala ngayon",
  settings: {
    title: "Kailan at paano",
    time: "Oras",
    newBills: "Sa bagong bill, paalalahanan ako",
    hideAmounts: "Itago ang mga halaga",
    hideAmountsHelp: "Mababasa ng sinumang makakakita sa phone mo ang abiso. Inaalis nito ang halaga.",
  },
  request: {
    title: "Gusto mo ba ng paalala bago ang araw ng bayaran?",
    message: "Itatanong ng phone mo kung puwedeng magpadala ng abiso ang ListBud. Piliin ang Allow o Payagan.",
    allow: "I-on ang mga paalala",
    later: "Huwag muna",
  },
  notification: {
    hidden: "Buksan ang ListBud para makita ang halaga.",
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
