export const reminders = {
  title: "Reminders",
  request: {
    title: "Do you want a reminder before a bill is due?",
    message: "Your phone will ask if ListBud may send you notifications. Choose Allow.",
    allow: "Turn on reminders",
    later: "Not now",
  },
  notification: {
    noAmount: "Add the amount when the bill arrives.",
    today: "{{bills}} bills are due today",
    tomorrow: "{{bills}} bills are due tomorrow",
    ahead: "{{bills}} bills are due in {{days}} days",
  },
  empty: {
    none: "Reminders for your bills will show here.",
    action: "Add a bill",
  },
} as const;
