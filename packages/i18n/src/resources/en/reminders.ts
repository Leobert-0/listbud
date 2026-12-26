export const reminders = {
  title: "Reminders",
  off: "Reminders are off. Bills still show here by due date.",
  openSettings: "Open settings",
  coming: "Coming reminders",
  showAll: "Show all reminders",
  noneComing: "Every bill with a reminder is paid. New ones show here when the next bills come.",
  today: "Reminders for today",
  settings: {
    title: "When and how",
    time: "Time",
    newBills: "For a new bill, remind me",
    hideAmounts: "Hide amounts",
    hideAmountsHelp: "Anyone who sees your phone can read a notification. This leaves the amount out.",
  },
  request: {
    title: "Do you want a reminder before a bill is due?",
    message: "Your phone will ask if ListBud may send you notifications. Choose Allow.",
    allow: "Turn on reminders",
    later: "Not now",
  },
  notification: {
    hidden: "Open ListBud to see the amount.",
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
