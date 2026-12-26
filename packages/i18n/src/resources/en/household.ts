export const household = {
  title: "Household",
  members: "Members",
  you: "{{name}} (you)",
  role: { owner: "Owner", member: "Member", viewer: "Viewer" },
  roleHelp: {
    owner: "Owners do everything, and also invite people and set budgets.",
    member: "Members add and change bills, expenses and receipts.",
    viewer: "Viewers only look.",
  },
  empty: {
    alone: "Only you can see these records. Invite someone to share them.",
    action: "Invite someone",
    signIn: "Sharing needs an account, so that only your family sees the records.",
  },
  invite: {
    title: "Invite code",
    help: 'Give it to one person. They sign in to ListBud and choose "Join with a code".',
    until: "Works once, until {{date}}",
    copy: "Copy",
    copied: "Code copied",
    share: "Share",
    another: "Make another code",
    message:
      'Join {{household}} on ListBud. Sign in, choose "Join with a code" and enter {{code}}. It works until {{date}}.',
  },
  menu: {
    label: "Change {{name}}",
    owner: "Make an owner",
    member: "Make a member",
    viewer: "Make a viewer",
    remove: "Remove from the household",
  },
  done: {
    owner: "{{name}} is an owner now",
    member: "{{name}} is a member now",
    viewer: "{{name}} is a viewer now",
    removed: "{{name}} was removed",
  },
  remove: {
    ask: "Remove {{name}}?",
    help: "{{name}} cannot see this household any more. ListBud clears it from their phone the next time it connects. What they added stays here.",
    action: "Remove",
  },
  leave: {
    title: "Leave this household",
    help: "Its records go from this device. The others keep everything, also what you added.",
    action: "Leave",
    ask: "Leave {{household}}?",
    waiting_one:
      "{{count}} change or photo was not sent yet. ListBud tries once more. If that does not work, it is lost.",
    waiting_other:
      "{{count}} changes or photos were not sent yet. ListBud tries once more. What does not go through is lost.",
  },
  removed: {
    title: "You are not in {{household}} any more",
    help: "Its records and photos go from this device now.",
    waiting_one: "{{count}} change or photo that was not sent goes too.",
    waiting_other: "{{count}} changes or photos that were not sent go too.",
    action: "OK",
  },
} as const;
