/** The privacy notice. It has to stay true: change it together with what the app keeps or sends. */
export const privacy = {
  title: "Privacy",
  intro: "What ListBud keeps, where it is, and who can see it.",
  link: "How ListBud keeps your records",
  device: {
    title: "On this device",
    text: "Your bills, payments, expenses, photos of receipts, reminders and questions to Ask are kept on this device. ListBud does not read your contacts or your location, and takes the location out of photos. It has no ads, and nothing in it follows what you do.",
  },
  server: {
    title: "With an account",
    text: "Your email address, and the names, records and receipts of your household, are then also on a server of Supabase in Singapore. That is how your family sees the same records, and how they come back when you lose this phone. Reminders and conversations with Ask stay on this device.",
  },
  people: {
    title: "Who can see them",
    text: "Everyone in your household sees all of its records and receipts. Other families cannot. The team that runs ListBud can reach the server.",
  },
  ask: {
    title: "Ask",
    text: "Ask answers questions on this device using your household records. Your questions and answers stay here, even when you sign in.",
  },
  erase: {
    title: "Erasing",
    text: "What you delete does not show any more, but it stays on the server, marked as deleted. To have your account and your records erased from the server, write to us. When you uninstall the app, everything on this device is erased.",
  },
  eraseDevice: {
    title: "Erasing",
    text: "Your records are only on this device. When you uninstall the app or clear its data, they are gone, unless you have a backup file.",
  },
  rights: {
    title: "Your rights",
    text: "Under the Data Privacy Act of 2012 (RA 10173) you may know what is kept about you, get a copy, have it corrected or erased, and object to its use. Export in Settings gives you a copy. You can also complain to the National Privacy Commission.",
  },
  contact: {
    title: "Questions",
    text: "Write to us about your data:",
  },
} as const;
