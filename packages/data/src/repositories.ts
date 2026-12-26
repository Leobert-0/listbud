import type {
  Backup,
  Bill,
  BillInput,
  BillPeriod,
  Budget,
  BudgetInput,
  CategoryKind,
  CategoryPreferenceInput,
  Centavos,
  Conversation,
  CustomCategory,
  CustomCategoryInput,
  Expense,
  ExpenseInput,
  Household,
  HouseholdInput,
  LocalDate,
  Member,
  Payment,
  PaymentInput,
  Receipt,
  ReceiptInput,
  ReceiptLink,
  Reminder,
  ReminderInput,
  Result,
  SyncConflict,
  Usage,
} from "@listbud/domain";
import type { CategoryDefinition } from "@listbud/ledger";

/** Both ends are included. */
export type DateRange = { from: LocalDate; to: LocalDate };

export type HouseholdRepository = {
  /** Null on a new device, before anyone has set up a household. */
  current(): Promise<Result<Household | null>>;
  create(input: HouseholdInput): Promise<Result<Household>>;
};

export type MemberRepository = {
  list(): Promise<Result<Member[]>>;
  /** Who uses this device. Null until the first sign-in: then it is whoever set up the household. */
  currentUserId(): Promise<Result<string | null>>;
};

/** `basedOn` is the `updatedAt` that a form started from. When a newer version came meanwhile, both are kept. */
export type SaveOptions = { basedOn?: string | undefined };

export type BillRepository = {
  /** By name. */
  list(): Promise<Result<Bill[]>>;
  get(id: string): Promise<Result<Bill>>;
  /** Also makes the periods of a new bill, and moves the coming ones of an edited bill. */
  save(input: BillInput, today: LocalDate, options?: SaveOptions): Promise<Result<Bill>>;
  /** Stops new periods after this date. History stays. */
  end(id: string, lastDueOn: LocalDate): Promise<Result<Bill>>;
  remove(id: string): Promise<Result<void>>;
  /** Creates every missing period up to 60 days ahead, and says how many. Running it twice changes nothing. */
  ensurePeriods(today: LocalDate): Promise<Result<number>>;
};

export type BillPeriodRepository = {
  /** Soonest first. */
  listByDueDate(filter?: Partial<DateRange> & { billId?: string }): Promise<Result<BillPeriod[]>>;
  get(id: string): Promise<Result<BillPeriod>>;
  setAmount(id: string, change: { amountCentavos: Centavos | null; usage: Usage | null }): Promise<Result<BillPeriod>>;
};

export type PaymentRepository = {
  /** Newest first. */
  list(range?: Partial<DateRange>): Promise<Result<Payment[]>>;
  listByPeriod(billPeriodId: string): Promise<Result<Payment[]>>;
  /** Also sets the period's amount when it was not known yet. */
  record(input: PaymentInput): Promise<Result<Payment>>;
  remove(id: string): Promise<Result<void>>;
};

export type ExpenseFilter = Partial<DateRange> & { categoryId?: string; search?: string };
export type ExpenseRepository = {
  /** Newest first. Search looks in the shop and the note. */
  list(filter?: ExpenseFilter): Promise<Result<Expense[]>>;
  get(id: string): Promise<Result<Expense>>;
  save(input: ExpenseInput, options?: SaveOptions): Promise<Result<Expense>>;
  remove(id: string): Promise<Result<void>>;
};

export type ReceiptRepository = {
  /** Newest first. `linkedTo: null` gives the receipts that nobody has linked yet. */
  list(filter?: { linkedTo?: ReceiptLink | null }): Promise<Result<Receipt[]>>;
  get(id: string): Promise<Result<Receipt>>;
  /** Call this before the first file is written. Without a record, the files count as left over from then on. */
  announce(id: string, now: Date): Promise<Result<void>>;
  /** Write the image to the file store first, under the same ID. */
  create(input: ReceiptInput): Promise<Result<Receipt>>;
  /** Announced before this moment and never created: the app was closed in between. Nothing else is ever left over. */
  leftOver(before: Date): Promise<Result<string[]>>;
  /** After the files of a left over receipt are deleted. */
  forget(id: string): Promise<Result<void>>;
  link(id: string, linkedTo: ReceiptLink | null): Promise<Result<Receipt>>;
  /** Leaves the photo in the file store, so that restore() brings back the whole receipt. */
  remove(id: string): Promise<Result<void>>;
  restore(receipt: Receipt): Promise<Result<Receipt>>;
};

/** A built-in category has a nameKey; a custom or renamed one has a customName. */
export type Category = {
  id: string;
  kind: CategoryKind;
  icon: string;
  hidden: boolean;
  nameKey: CategoryDefinition["nameKey"] | null;
  customName: string | null;
};
export type CategoryRepository = {
  /** Built-in categories in their own order, then custom ones by name. Hidden ones are included. */
  list(): Promise<Result<Category[]>>;
  saveCustom(input: CustomCategoryInput): Promise<Result<CustomCategory>>;
  removeCustom(id: string): Promise<Result<void>>;
  setPreference(input: CategoryPreferenceInput): Promise<Result<void>>;
};

export type BudgetRepository = {
  /** Oldest month first. */
  list(): Promise<Result<Budget[]>>;
  save(input: BudgetInput): Promise<Result<Budget>>;
  remove(id: string): Promise<Result<void>>;
};

export type ReminderRepository = {
  /** Soonest first. */
  list(): Promise<Result<Reminder[]>>;
  /**
   * The new ones get higher numbers than the ones before. The number is also the ID of the notification, and Android
   * takes a notification away from the screen when another one with its ID is scheduled.
   */
  replaceAll(reminders: readonly ReminderInput[]): Promise<Result<Reminder[]>>;
};

export type ConversationRepository = {
  list(): Promise<Result<Conversation[]>>;
  get(id: string): Promise<Result<Conversation>>;
  save(conversation: Conversation): Promise<Result<Conversation>>;
  remove(id: string): Promise<Result<void>>;
};

/** Records that two people changed. The version of the household is in use, and the other one waits here. */
export type ConflictRepository = {
  /** Oldest first. */
  list(): Promise<Result<SyncConflict[]>>;
  keepTheirs(id: string): Promise<Result<void>>;
  useMine(id: string): Promise<Result<void>>;
};

export type BackupRepository = {
  /** Every record of the household, without the photos. */
  create(now: Date): Promise<Result<Backup>>;
  /** Only into a household without records that nobody has signed in to. */
  canRestore(): Promise<Result<boolean>>;
  /** The household of the backup takes the place of the empty one. All of it is written, or nothing. */
  restore(backup: Backup): Promise<Result<void>>;
};

export type Repositories = {
  households: HouseholdRepository;
  members: MemberRepository;
  bills: BillRepository;
  billPeriods: BillPeriodRepository;
  payments: PaymentRepository;
  expenses: ExpenseRepository;
  receipts: ReceiptRepository;
  categories: CategoryRepository;
  budgets: BudgetRepository;
  reminders: ReminderRepository;
  conversations: ConversationRepository;
  conflicts: ConflictRepository;
  backups: BackupRepository;
};
