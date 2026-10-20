CREATE TABLE "farm_loan_payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"loan_id" uuid NOT NULL,
	"date" date NOT NULL,
	"amount" bigint NOT NULL,
	"note" text,
	CONSTRAINT "farm_loan_payments_client_id_unique" UNIQUE("client_id"),
	CONSTRAINT "farm_loan_payments_positive" CHECK ("farm_loan_payments"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "farm_loans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"lender" text NOT NULL,
	"amount" bigint NOT NULL,
	"received_on" date NOT NULL,
	"annual_rate" numeric(6, 4) NOT NULL,
	"frequency" text NOT NULL,
	"installment" bigint NOT NULL,
	"installments" integer NOT NULL,
	"first_due_on" date NOT NULL,
	"note" text,
	CONSTRAINT "farm_loans_client_id_unique" UNIQUE("client_id"),
	CONSTRAINT "farm_loans_amount_positive" CHECK ("farm_loans"."amount" > 0),
	CONSTRAINT "farm_loans_installment_positive" CHECK ("farm_loans"."installment" > 0),
	CONSTRAINT "farm_loans_installments_range" CHECK ("farm_loans"."installments" between 1 and 600),
	CONSTRAINT "farm_loans_rate_range" CHECK ("farm_loans"."annual_rate" >= 0 and "farm_loans"."annual_rate" <= 5),
	CONSTRAINT "farm_loans_known_frequency" CHECK ("farm_loans"."frequency" in ('weekly','monthly','quarterly')),
	CONSTRAINT "farm_loans_first_due_after_received" CHECK ("farm_loans"."first_due_on" >= "farm_loans"."received_on")
);
--> statement-breakpoint
ALTER TABLE "farm_loan_payments" ADD CONSTRAINT "farm_loan_payments_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farm_loan_payments" ADD CONSTRAINT "farm_loan_payments_loan_id_farm_loans_id_fk" FOREIGN KEY ("loan_id") REFERENCES "public"."farm_loans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farm_loans" ADD CONSTRAINT "farm_loans_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "farm_loan_payments_loan" ON "farm_loan_payments" USING btree ("loan_id");