export const errors = {
  name: {
    required: "Maglagay ng pangalan",
    tooLong: "Gumamit ng mas maikling pangalan",
  },
  email: {
    invalid: "Maglagay ng email address, tulad ng name@example.com",
  },
  password: {
    required: "Ilagay ang password mo",
    tooShort: "Gumamit ng hindi bababa sa 8 karakter",
  },
  inviteCode: {
    invalid: "Ilagay ang 10 letra at numero ng code",
  },
  category: {
    required: "Pumili ng kategorya",
  },
  amount: {
    aboveZero: "Maglagay ng halagang higit sa zero",
  },
  date: {
    invalid: "Pumili ng tamang petsa",
    future: "Pumili ng ngayon o mas maagang araw",
  },
  month: {
    invalid: "Pumili ng tamang buwan",
  },
  number: {
    invalid: "Maglagay ng numero",
  },
  record: {
    invalid: "Hindi ito na-save. Tingnan ulit ang inilagay mo.",
    notFound: "Wala na ito rito. Baka may nagbura na nito.",
  },
  account: {
    notReady: "Hindi pa handa ang mga account. Magagamit mo ang app sa device na ito kahit wala nito.",
  },
  screen: {
    failed: "Hindi maipakita ang screen na ito. Subukan ulit, o pumunta sa Home.",
  },
  database: {
    failed: "Hindi mabuksan ang mga tala mo. Isara ang app, buksan ulit, at subukang muli.",
  },
  receipts: {
    tooMany: "Hanggang 5 litrato lang ang kasya rito. Mag-alis muna ng isa.",
  },
  camera: {
    cancelled: "Walang nakunang litrato",
    denied:
      "Hindi pinapayagan ang ListBud na gamitin ang camera. Payagan ito sa settings ng phone, o pumili na lang ng litrato.",
    noPhoto: "Hindi dumating ang litrato. Kunan ulit.",
    unavailable: "Hindi mabuksan ang camera. Puwede kang pumili na lang ng litrato.",
  },
  files: {
    storageFull: "Puno na ang phone mo. Magbawas muna ng laman, saka subukan ulit.",
    failed: "Hindi na-save ang litrato. Subukan ulit.",
    missing: "Wala sa device na ito ang litratong ito",
    pdfTooLarge: "Mas malaki sa 5 MB ang PDF na ito. Pumili ng mas maliit, o kunan ito ng litrato.",
    notAPhoto: "Hindi mabuksan ang file na ito bilang litrato. Pumili ng iba.",
  },
  backup: {
    invalid: "Hindi ito backup ng ListBud, o sira ang file. Pumili ng iba.",
    newer: "Galing ang backup na ito sa mas bagong ListBud. I-update ang app, saka subukan ulit.",
    notEmpty: "Sa walang lamang sambahayan lang puwedeng ibalik ang backup. May mga tala na rito.",
  },
  share: {
    failed: "Hindi ito naibahagi. Subukan ulit.",
  },
  notifications: {
    failed: "Hindi na-set ang mga paalala. Subukan ulit.",
    browser: "Sa loob ng app lalabas ang mga paalala kapag browser ang gamit mo",
  },
  ask: {
    failed: "Hindi mahanap sa mga tala mo. Subukang itanong sa ibang paraan.",
  },
  network: {
    unknown: "Hindi matingnan ang koneksyon",
  },
} as const;
