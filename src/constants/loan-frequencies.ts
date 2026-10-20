// How often a farm loan is repaid, with the words the form and schedule use
export const LOAN_FREQUENCIES = ["weekly", "monthly", "quarterly"] as const;
export type LoanFrequency = (typeof LOAN_FREQUENCIES)[number];

export const FREQUENCY_LABEL: Record<LoanFrequency, string> = { weekly: "Every week", monthly: "Every month", quarterly: "Every 3 months" };

// "a month", for "₦50,000 a month"
export const FREQUENCY_PER: Record<LoanFrequency, string> = { weekly: "a week", monthly: "a month", quarterly: "every 3 months" };
