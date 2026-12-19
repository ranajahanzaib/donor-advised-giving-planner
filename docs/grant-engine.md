# Grant engine

Amounts are integer cents. Allocation uses largest remainders with input order as the tie breaker. Recurrences use calendar dates and preserve the original day of month, clamping to the last day when necessary. Dates are date-only values evaluated in UTC.

The engine rejects duplicate rule IDs and overlapping recipient/date pairs. Reconciliation subtracts planned recommendations, reserve, and disbursements dated after the reported balance snapshot. Disbursements use the donor-reported disbursement date when available. Legacy records use the scheduled date. Disbursements on or before the snapshot date are assumed reflected in that balance. Update the snapshot only after confirming this assumption against the sponsor's balance.

Confirmed and otherwise manually recorded occurrences are retained when activating a new plan. Historical records can be reviewed in the calendar. The sponsor remains responsible for approval and disbursement.
