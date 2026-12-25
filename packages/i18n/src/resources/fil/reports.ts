export const reports = {
  title: "Ulat",
  byCategory: "Ayon sa kategorya",
  smaller: "Mas maliliit na kategorya",
  share: { percent: "{{percent}}%", small: "Wala pang 1%" },
  category: {
    spent: "ang nagastos noong {{month}}",
    spentSoFar: "na ang nagastos ngayong {{month}}",
    records: "Mga tala ng {{month}}",
  },
  trend: {
    title: "{{count}} buwan hanggang {{month}}",
    choose: "Ilang buwan",
    months: "{{count}} buwan",
  },
  usage: {
    title: "{{quantity}} {{unit}} sa bill ng {{month}}",
    perUnit: "<amount/> bawat {{unit}}",
    used: "Nagamit sa {{unit}}",
    price: "Presyo bawat {{unit}}",
  },
  empty: {
    month: "Walang bayad o gastos sa {{month}}.",
    none: "Lalabas ang ulat kapag may bayad o gastos na sa buwang ito.",
    action: "Magdagdag ng gastos",
  },
} as const;
