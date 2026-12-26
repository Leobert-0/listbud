export const household = {
  title: "Sambahayan",
  members: "Mga miyembro",
  you: "{{name}} (ikaw)",
  role: { owner: "May-ari", member: "Miyembro", viewer: "Tagatingin" },
  roleHelp: {
    owner: "Magagawa ng may-ari ang lahat, pati ang mag-imbita at magtakda ng budget.",
    member: "Nagdaragdag at nagbabago ang miyembro ng mga bill, gastos at resibo.",
    viewer: "Tumitingin lang ang tagatingin.",
  },
  empty: {
    alone: "Ikaw lang ang nakakakita sa mga talang ito. Mag-imbita ng makakasama.",
    action: "Mag-imbita",
    signIn: "Kailangan ng account sa pagbabahagi, para pamilya mo lang ang makakita sa mga tala.",
  },
  invite: {
    title: "Code ng imbitasyon",
    help: 'Ibigay ito sa isang tao. Mag-sign in siya sa ListBud at piliin ang "Sumali gamit ang code".',
    until: "Isang beses lang gagana, hanggang {{date}}",
    copy: "Kopyahin",
    copied: "Nakopya ang code",
    share: "Ibahagi",
    another: "Gumawa ng isa pang code",
    message:
      'Sumali sa {{household}} sa ListBud. Mag-sign in, piliin ang "Sumali gamit ang code" at ilagay ang {{code}}. Gagana ito hanggang {{date}}.',
  },
  menu: {
    label: "Baguhin si {{name}}",
    owner: "Gawing may-ari",
    member: "Gawing miyembro",
    viewer: "Gawing tagatingin",
    remove: "Alisin sa sambahayan",
  },
  done: {
    owner: "May-ari na si {{name}}",
    member: "Miyembro na si {{name}}",
    viewer: "Tagatingin na si {{name}}",
    removed: "Naalis na si {{name}}",
  },
  remove: {
    ask: "Alisin si {{name}}?",
    help: "Hindi na makikita ni {{name}} ang sambahayang ito. Buburahin ito ng ListBud sa phone niya sa susunod na koneksyon. Mananatili rito ang mga idinagdag niya.",
    action: "Alisin",
  },
  leave: {
    title: "Umalis sa sambahayang ito",
    help: "Mawawala sa device na ito ang mga tala. Mananatili sa iba ang lahat, pati ang mga idinagdag mo.",
    action: "Umalis",
    ask: "Umalis sa {{household}}?",
    waiting_one:
      "{{count}} pagbabago o litrato ang hindi pa naipapadala. Susubukan pa ito ng ListBud nang isang beses. Kapag hindi gumana, mawawala ito.",
    waiting_other:
      "{{count}} pagbabago o litrato ang hindi pa naipapadala. Susubukan pa ito ng ListBud nang isang beses. Mawawala ang hindi naipadala.",
  },
  removed: {
    title: "Wala ka na sa {{household}}",
    help: "Mawawala na sa device na ito ang mga tala at litrato nito.",
    waiting_one: "Kasamang mawawala ang {{count}} pagbabago o litratong hindi naipadala.",
    waiting_other: "Kasamang mawawala ang {{count}} pagbabago o litratong hindi naipadala.",
    action: "OK",
  },
} as const;
