// A vet's visit to a Set or the farm, with what they found and advised
import { sql } from "drizzle-orm";
import { boolean, check, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { commonColumns } from "@/db/schema/_common";
import { farmDay, money } from "@/db/schema/_columns";
import { expenses } from "@/db/schema/expenses";
import { sets } from "@/db/schema/sets";

export const vetVisits = pgTable(
  "vet_visits",
  {
    ...commonColumns("vet_visits"),
    setId: uuid().references(() => sets.id),
    overhead: boolean().notNull().default(false),
    date: farmDay().notNull(),
    vetName: text().notNull(),
    reason: text(),
    findings: text(),
    cost: money(),
    // The Vet visits expense, when a cost was entered
    expenseId: uuid()
      .unique("vet_visits_expense_id_unique")
      .references(() => expenses.id),
  },
  (t) => [
    index("vet_visits_date").on(t.date),
    index("vet_visits_set").on(t.setId),
    check("vet_visits_set_or_overhead", sql`(${t.setId} is not null) <> ${t.overhead}`),
    check("vet_visits_cost_positive", sql`${t.cost} is null or ${t.cost} >= 0`),
  ],
);
