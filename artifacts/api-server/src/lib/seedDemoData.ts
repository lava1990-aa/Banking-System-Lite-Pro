import {
  db,
  bankAccountsTable,
  transactionsTable,
  cardsTable,
  savingsGoalsTable,
  loansTable,
  notificationsTable,
  beneficiariesTable,
} from "@workspace/db";
import type { InferInsertModel } from "drizzle-orm";

type TransactionInsert = InferInsertModel<typeof transactionsTable>;

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

function cardNum(): string {
  const g = () => Math.floor(1000 + Math.random() * 9000).toString();
  return `${g()} ${g()} ${g()} ${g()}`;
}

function expiry(yearsFromNow: number): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + yearsFromNow);
  return `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getFullYear()).slice(2)}`;
}

function cvv(): string {
  return Math.floor(100 + Math.random() * 900).toString();
}

function ref(): string {
  return `TXN${Date.now()}${Math.floor(Math.random() * 9999)}`;
}

export async function seedDemoData(userId: string, firstName: string | null): Promise<void> {
  const holderName = (firstName ?? "Nova").toUpperCase() + " USER";

  // ─── Accounts ────────────────────────────────────────────────────────────────
  const [checking] = await db.insert(bankAccountsTable).values({
    userId,
    accountNumber: `NS${Date.now().toString().slice(-10)}`,
    accountType: "checking",
    currency: "USD",
    balance: "18432.50",
    availableBalance: "18432.50",
    status: "active",
    iban: "GB29NWBK60161331926819",
    swift: "NSAFGB2L",
  }).returning();

  const [savings] = await db.insert(bankAccountsTable).values({
    userId,
    accountNumber: `NS${(Date.now() + 1).toString().slice(-10)}`,
    accountType: "savings",
    currency: "USD",
    balance: "6250.00",
    availableBalance: "6250.00",
    status: "active",
    iban: "GB29NWBK60161331926820",
    swift: "NSAFGB2L",
  }).returning();

  // ─── Cards ────────────────────────────────────────────────────────────────────
  await db.insert(cardsTable).values([
    {
      userId,
      accountId: checking.id,
      cardNumber: cardNum(),
      cardType: "virtual",
      status: "active",
      cardholderName: holderName,
      expiryDate: expiry(4),
      cvv: cvv(),
      spendingLimit: "2500.00",
      spendingLimitPeriod: "monthly",
      color: "#1E3A8A",
    },
    {
      userId,
      accountId: savings.id,
      cardNumber: cardNum(),
      cardType: "physical",
      status: "active",
      cardholderName: holderName,
      expiryDate: expiry(3),
      cvv: cvv(),
      color: "#0F172A",
    },
  ]);

  // ─── Beneficiaries ────────────────────────────────────────────────────────────
  await db.insert(beneficiariesTable).values([
    {
      userId,
      name: "Alex Morgan",
      accountNumber: "4020123456789",
      bankName: "Chase Bank",
      iban: "GB29NWBK60161331926821",
      email: "alex.morgan@email.com",
      currency: "USD",
    },
    {
      userId,
      name: "Priya Sharma",
      accountNumber: "5060987654321",
      bankName: "Barclays",
      iban: "GB29NWBK60161331926822",
      email: "priya.sharma@email.com",
      currency: "USD",
    },
    {
      userId,
      name: "James O'Brien",
      accountNumber: "3040112233445",
      bankName: "Wells Fargo",
      iban: "GB29NWBK60161331926823",
      email: "james.obrien@email.com",
      currency: "USD",
    },
  ]);

  // ─── Transactions ─────────────────────────────────────────────────────────────
  const txData: Array<{
    daysBack: number;
    type: TransactionInsert["type"];
    amount: string;
    desc: string;
    category: string;
    recipient: string;
    status: TransactionInsert["status"];
    isDeposit?: boolean;
  }> = [
    // Salary deposits
    { daysBack: 175, type: "deposit", amount: "5200.00", desc: "Monthly Salary", category: "Income", recipient: "Nova Safety Corp", status: "completed", isDeposit: true },
    { daysBack: 145, type: "deposit", amount: "5200.00", desc: "Monthly Salary", category: "Income", recipient: "Nova Safety Corp", status: "completed", isDeposit: true },
    { daysBack: 115, type: "deposit", amount: "5200.00", desc: "Monthly Salary", category: "Income", recipient: "Nova Safety Corp", status: "completed", isDeposit: true },
    { daysBack: 85, type: "deposit", amount: "5200.00", desc: "Monthly Salary", category: "Income", recipient: "Nova Safety Corp", status: "completed", isDeposit: true },
    { daysBack: 55, type: "deposit", amount: "5500.00", desc: "Monthly Salary", category: "Income", recipient: "Nova Safety Corp", status: "completed", isDeposit: true },
    { daysBack: 25, type: "deposit", amount: "5500.00", desc: "Monthly Salary", category: "Income", recipient: "Nova Safety Corp", status: "completed", isDeposit: true },
    // Freelance
    { daysBack: 160, type: "deposit", amount: "850.00", desc: "Freelance - Web Design", category: "Income", recipient: "Studio Kova", status: "completed", isDeposit: true },
    { daysBack: 90, type: "deposit", amount: "1200.00", desc: "Freelance - Consulting", category: "Income", recipient: "Apex Digital", status: "completed", isDeposit: true },
    { daysBack: 30, type: "deposit", amount: "650.00", desc: "Freelance - Copywriting", category: "Income", recipient: "Bright Media", status: "completed", isDeposit: true },
    // Rent
    { daysBack: 170, type: "payment", amount: "1800.00", desc: "Rent - Month 1", category: "Housing", recipient: "Greenfield Properties", status: "completed" },
    { daysBack: 140, type: "payment", amount: "1800.00", desc: "Rent - Month 2", category: "Housing", recipient: "Greenfield Properties", status: "completed" },
    { daysBack: 110, type: "payment", amount: "1800.00", desc: "Rent - Month 3", category: "Housing", recipient: "Greenfield Properties", status: "completed" },
    { daysBack: 80, type: "payment", amount: "1800.00", desc: "Rent - Month 4", category: "Housing", recipient: "Greenfield Properties", status: "completed" },
    { daysBack: 50, type: "payment", amount: "1800.00", desc: "Rent - Month 5", category: "Housing", recipient: "Greenfield Properties", status: "completed" },
    { daysBack: 20, type: "payment", amount: "1800.00", desc: "Rent - Month 6", category: "Housing", recipient: "Greenfield Properties", status: "completed" },
    // Groceries
    { daysBack: 168, type: "payment", amount: "124.30", desc: "Whole Foods Market", category: "Groceries", recipient: "Whole Foods", status: "completed" },
    { daysBack: 155, type: "payment", amount: "89.45", desc: "Trader Joe's", category: "Groceries", recipient: "Trader Joe's", status: "completed" },
    { daysBack: 130, type: "payment", amount: "112.80", desc: "Whole Foods Market", category: "Groceries", recipient: "Whole Foods", status: "completed" },
    { daysBack: 105, type: "payment", amount: "76.20", desc: "Local Market", category: "Groceries", recipient: "FreshMart", status: "completed" },
    { daysBack: 75, type: "payment", amount: "138.90", desc: "Whole Foods Market", category: "Groceries", recipient: "Whole Foods", status: "completed" },
    { daysBack: 45, type: "payment", amount: "95.60", desc: "Trader Joe's", category: "Groceries", recipient: "Trader Joe's", status: "completed" },
    { daysBack: 12, type: "payment", amount: "143.25", desc: "Whole Foods Market", category: "Groceries", recipient: "Whole Foods", status: "completed" },
    // Dining
    { daysBack: 162, type: "payment", amount: "67.80", desc: "Dinner at Nobu", category: "Dining", recipient: "Nobu Restaurant", status: "completed" },
    { daysBack: 148, type: "payment", amount: "42.50", desc: "Lunch - The Ivy", category: "Dining", recipient: "The Ivy", status: "completed" },
    { daysBack: 120, type: "payment", amount: "88.00", desc: "Anniversary Dinner", category: "Dining", recipient: "Gordon Ramsay Bar & Grill", status: "completed" },
    { daysBack: 95, type: "payment", amount: "33.40", desc: "Coffee and Brunch", category: "Dining", recipient: "Blue Bottle Coffee", status: "completed" },
    { daysBack: 68, type: "payment", amount: "54.20", desc: "Business Lunch", category: "Dining", recipient: "The Capital Grille", status: "completed" },
    { daysBack: 38, type: "payment", amount: "29.90", desc: "Lunch", category: "Dining", recipient: "Sweetgreen", status: "completed" },
    { daysBack: 8, type: "payment", amount: "112.50", desc: "Team Dinner", category: "Dining", recipient: "Nobu Restaurant", status: "completed" },
    // Subscriptions
    { daysBack: 170, type: "fee", amount: "14.99", desc: "Netflix Premium", category: "Subscriptions", recipient: "Netflix", status: "completed" },
    { daysBack: 140, type: "fee", amount: "14.99", desc: "Netflix Premium", category: "Subscriptions", recipient: "Netflix", status: "completed" },
    { daysBack: 110, type: "fee", amount: "14.99", desc: "Netflix Premium", category: "Subscriptions", recipient: "Netflix", status: "completed" },
    { daysBack: 80, type: "fee", amount: "14.99", desc: "Netflix Premium", category: "Subscriptions", recipient: "Netflix", status: "completed" },
    { daysBack: 50, type: "fee", amount: "14.99", desc: "Netflix Premium", category: "Subscriptions", recipient: "Netflix", status: "completed" },
    { daysBack: 20, type: "fee", amount: "14.99", desc: "Netflix Premium", category: "Subscriptions", recipient: "Netflix", status: "completed" },
    { daysBack: 165, type: "fee", amount: "9.99", desc: "Spotify Premium", category: "Subscriptions", recipient: "Spotify", status: "completed" },
    { daysBack: 135, type: "fee", amount: "9.99", desc: "Spotify Premium", category: "Subscriptions", recipient: "Spotify", status: "completed" },
    { daysBack: 105, type: "fee", amount: "9.99", desc: "Spotify Premium", category: "Subscriptions", recipient: "Spotify", status: "completed" },
    { daysBack: 75, type: "fee", amount: "9.99", desc: "Spotify Premium", category: "Subscriptions", recipient: "Spotify", status: "completed" },
    { daysBack: 45, type: "fee", amount: "9.99", desc: "Spotify Premium", category: "Subscriptions", recipient: "Spotify", status: "completed" },
    { daysBack: 15, type: "fee", amount: "9.99", desc: "Spotify Premium", category: "Subscriptions", recipient: "Spotify", status: "completed" },
    // Transport
    { daysBack: 158, type: "payment", amount: "34.50", desc: "Uber - Airport Run", category: "Transport", recipient: "Uber", status: "completed" },
    { daysBack: 125, type: "payment", amount: "18.20", desc: "Lyft - Downtown", category: "Transport", recipient: "Lyft", status: "completed" },
    { daysBack: 88, type: "payment", amount: "245.00", desc: "Flight - JFK to LAX", category: "Transport", recipient: "Delta Airlines", status: "completed" },
    { daysBack: 60, type: "payment", amount: "22.80", desc: "Uber - Meeting", category: "Transport", recipient: "Uber", status: "completed" },
    { daysBack: 18, type: "payment", amount: "15.40", desc: "Lyft", category: "Transport", recipient: "Lyft", status: "completed" },
    // Transfers
    { daysBack: 150, type: "transfer", amount: "500.00", desc: "Rent split - Alex", category: "Transfer", recipient: "Alex Morgan", status: "completed" },
    { daysBack: 60, type: "transfer", amount: "250.00", desc: "Dinner split", category: "Transfer", recipient: "Priya Sharma", status: "completed" },
    // Shopping
    { daysBack: 142, type: "payment", amount: "189.99", desc: "Amazon - Electronics", category: "Shopping", recipient: "Amazon", status: "completed" },
    { daysBack: 100, type: "payment", amount: "320.00", desc: "Apple Store - AirPods Pro", category: "Shopping", recipient: "Apple", status: "completed" },
    { daysBack: 55, type: "payment", amount: "78.50", desc: "ASOS - Clothing", category: "Shopping", recipient: "ASOS", status: "completed" },
    { daysBack: 22, type: "payment", amount: "244.99", desc: "Nike - Trainers", category: "Shopping", recipient: "Nike", status: "completed" },
    // Fitness
    { daysBack: 172, type: "fee", amount: "49.99", desc: "Equinox Gym", category: "Health", recipient: "Equinox", status: "completed" },
    { daysBack: 142, type: "fee", amount: "49.99", desc: "Equinox Gym", category: "Health", recipient: "Equinox", status: "completed" },
    { daysBack: 112, type: "fee", amount: "49.99", desc: "Equinox Gym", category: "Health", recipient: "Equinox", status: "completed" },
    { daysBack: 82, type: "fee", amount: "49.99", desc: "Equinox Gym", category: "Health", recipient: "Equinox", status: "completed" },
    { daysBack: 52, type: "fee", amount: "49.99", desc: "Equinox Gym", category: "Health", recipient: "Equinox", status: "completed" },
    { daysBack: 22, type: "fee", amount: "49.99", desc: "Equinox Gym", category: "Health", recipient: "Equinox", status: "completed" },
    // Utilities
    { daysBack: 168, type: "payment", amount: "94.20", desc: "ConEd - Electric Bill", category: "Utilities", recipient: "ConEdison", status: "completed" },
    { daysBack: 138, type: "payment", amount: "87.50", desc: "ConEd - Electric Bill", category: "Utilities", recipient: "ConEdison", status: "completed" },
    { daysBack: 108, type: "payment", amount: "102.30", desc: "ConEd - Electric Bill", category: "Utilities", recipient: "ConEdison", status: "completed" },
    { daysBack: 78, type: "payment", amount: "91.80", desc: "ConEd - Electric Bill", category: "Utilities", recipient: "ConEdison", status: "completed" },
    { daysBack: 48, type: "payment", amount: "78.60", desc: "ConEd - Electric Bill", category: "Utilities", recipient: "ConEdison", status: "completed" },
    { daysBack: 18, type: "payment", amount: "85.90", desc: "ConEd - Electric Bill", category: "Utilities", recipient: "ConEdison", status: "completed" },
    // Pending
    { daysBack: 0, type: "payment", amount: "1200.00", desc: "Wire Transfer - Processing", category: "Transfer", recipient: "James O'Brien", status: "pending" },
    { daysBack: 1, type: "deposit", amount: "750.00", desc: "Refund - Amazon Return", category: "Shopping", recipient: "Amazon", status: "pending", isDeposit: true },
  ];

  // Insert in batches of 10 to avoid overwhelming the DB
  const batchSize = 10;
  for (let i = 0; i < txData.length; i += batchSize) {
    const batch = txData.slice(i, i + batchSize);
    await db.insert(transactionsTable).values(
      batch.map((tx): TransactionInsert => ({
        userId,
        fromAccountId: tx.isDeposit ? null : checking.id,
        toAccountId: tx.isDeposit ? checking.id : null,
        amount: tx.amount,
        currency: "USD",
        type: tx.type,
        status: tx.status,
        description: tx.desc,
        category: tx.category,
        reference: ref(),
        recipientName: tx.recipient,
        recipientAccount: null,
        createdAt: daysAgo(tx.daysBack),
      }))
    );
  }

  // ─── Savings Goals ────────────────────────────────────────────────────────────
  const yearFromNow = new Date();
  yearFromNow.setFullYear(yearFromNow.getFullYear() + 1);

  const fiveMonths = new Date();
  fiveMonths.setMonth(fiveMonths.getMonth() + 5);

  const twoYears = new Date();
  twoYears.setFullYear(twoYears.getFullYear() + 2);

  await db.insert(savingsGoalsTable).values([
    {
      userId,
      name: "Emergency Fund",
      targetAmount: "15000.00",
      currentAmount: "6250.00",
      currency: "USD",
      status: "active",
      deadline: twoYears,
      color: "#1E40AF",
      autoContribute: true,
      autoAmount: "500.00",
    },
    {
      userId,
      name: "Japan Vacation",
      targetAmount: "5000.00",
      currentAmount: "2800.00",
      currency: "USD",
      status: "active",
      deadline: fiveMonths,
      color: "#7C3AED",
      autoContribute: true,
      autoAmount: "300.00",
    },
    {
      userId,
      name: "New MacBook Pro",
      targetAmount: "3500.00",
      currentAmount: "3500.00",
      currency: "USD",
      status: "completed",
      color: "#059669",
      autoContribute: false,
    },
    {
      userId,
      name: "Home Down Payment",
      targetAmount: "80000.00",
      currentAmount: "12000.00",
      currency: "USD",
      status: "active",
      deadline: yearFromNow,
      color: "#DC2626",
      autoContribute: true,
      autoAmount: "1500.00",
    },
  ]);

  // ─── Loan ─────────────────────────────────────────────────────────────────────
  const nextPayment = new Date();
  nextPayment.setMonth(nextPayment.getMonth() + 1);
  nextPayment.setDate(1);

  await db.insert(loansTable).values({
    userId,
    principalAmount: "12000.00",
    outstandingBalance: "9840.50",
    currency: "USD",
    status: "active",
    interestRate: "7.50",
    termMonths: 36,
    monthlyPayment: "372.82",
    purpose: "Home renovation",
    nextPaymentDate: nextPayment,
  });

  // ─── Notifications ────────────────────────────────────────────────────────────
  await db.insert(notificationsTable).values([
    {
      userId,
      title: "Welcome to Nova Safety",
      message: "Your account is set up and ready to use. Explore your dashboard to get started.",
      type: "system",
      isRead: false,
      actionUrl: "/dashboard",
      createdAt: daysAgo(0),
    },
    {
      userId,
      title: "Salary Received",
      message: "A deposit of $5,500.00 has been credited to your Checking account.",
      type: "transaction",
      isRead: false,
      actionUrl: "/transactions",
      createdAt: daysAgo(25),
    },
    {
      userId,
      title: "Savings Milestone",
      message: "You have reached 56% of your Emergency Fund goal. Keep it up!",
      type: "alert",
      isRead: true,
      actionUrl: "/savings",
      createdAt: daysAgo(10),
    },
    {
      userId,
      title: "Loan Payment Due",
      message: "Your next loan payment of $372.82 is due on the 1st of next month.",
      type: "alert",
      isRead: false,
      actionUrl: "/loans",
      createdAt: daysAgo(3),
    },
    {
      userId,
      title: "Unusual Activity Detected",
      message: "A payment of $244.99 to Nike was flagged for review. If this was you, no action is needed.",
      type: "security",
      isRead: true,
      actionUrl: "/transactions",
      createdAt: daysAgo(22),
    },
    {
      userId,
      title: "Nova Safety Pro Available",
      message: "Upgrade to Nova Safety Pro for unlimited international transfers and premium support.",
      type: "promotion",
      isRead: true,
      actionUrl: "/settings",
      createdAt: daysAgo(15),
    },
  ]);
}
