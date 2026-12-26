export const errors = {
  name: {
    required: "Enter a name",
    tooLong: "Use a shorter name",
  },
  household: {
    needsOwner: "A household needs an owner. Make someone else an owner first.",
  },
  emailCode: {
    invalid: "Enter the 6 numbers from the email",
  },
  email: {
    invalid: "Enter an email address, such as name@example.com",
  },
  password: {
    required: "Enter your password",
    tooShort: "Use at least 8 characters",
  },
  inviteCode: {
    invalid: "Enter the 10 letters and numbers of the code",
    notValid: "This code does not work any more. Ask for a new one.",
  },
  category: {
    required: "Choose a category",
  },
  amount: {
    aboveZero: "Enter an amount above zero",
  },
  date: {
    invalid: "Choose a valid date",
    future: "Choose today or an earlier day",
  },
  month: {
    invalid: "Choose a valid month",
  },
  number: {
    invalid: "Enter a number",
  },
  record: {
    invalid: "This could not be saved. Check what you entered.",
    notFound: "This is no longer here. Someone may have deleted it.",
  },
  account: {
    notReady: "Accounts are not ready yet. You can use the app on this device without one.",
    wrong: "The email or the password is not right. Check both, then try again.",
    notConfirmed: "This email is not confirmed yet. Enter the code from the email.",
    exists: "This email already has an account. Sign in instead.",
    weakPassword: "This password is too easy to guess. Use a longer one.",
    samePassword: "This is the password you already have. Choose another one.",
    wrongCode: "This code is not right, or it is too old. Check it, or ask for a new one.",
    tooMany: "Too many tries. Wait a few minutes, then try again.",
    emailNotSent: "The email could not be sent. Try again later.",
    signInAgain: "Sign in again to go on. Your records are still here.",
    notAllowed: "Your role in this household does not allow this. Ask an owner.",
  },
  screen: {
    failed: "This screen could not be shown. Try again, or go to Home.",
  },
  database: {
    failed: "Your records could not be reached. Close the app, open it again and try once more.",
  },
  receipts: {
    tooMany: "You can keep up to 5 photos here. Remove one first.",
  },
  camera: {
    cancelled: "No photo was taken",
    denied: "ListBud may not use the camera. Allow it in the settings of your phone, or choose a photo instead.",
    noPhoto: "The photo did not arrive. Take it again.",
    unavailable: "The camera could not be opened. You can choose a photo instead.",
  },
  files: {
    storageFull: "Your phone is full. Free some space, then try again.",
    failed: "The photo could not be saved. Try again.",
    missing: "This photo is not on this device",
    needsConnection: "This photo shows when you have a connection",
    notSent: "This photo is still on the phone that took it",
    pdfTooLarge: "This PDF is larger than 5 MB. Choose a smaller one, or take a photo of it.",
    notAPhoto: "This file could not be opened as a photo. Choose another one.",
  },
  backup: {
    invalid: "This file is not a ListBud backup, or it is damaged. Choose another one.",
    newer: "This backup is from a newer version of ListBud. Update the app, then try again.",
    notEmpty: "A backup can only go into an empty household. This one already has records.",
  },
  share: {
    failed: "This could not be shared. Try again.",
    notCopied: "That could not be copied. Hold a finger on the text to select it.",
  },
  notifications: {
    failed: "Reminders could not be set. Try again.",
    browser: "Reminders appear inside the app when you use a browser",
  },
  ask: {
    failed: "Your records could not be looked up. Ask in another way.",
  },
  network: {
    unknown: "The connection could not be checked",
    offline: "There is no connection. Try again when you have one.",
    failed: "The server did not answer as it should. Try again in a moment.",
  },
} as const;
