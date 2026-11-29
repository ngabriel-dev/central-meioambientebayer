# Architecture
- Keep app collections and outgoing MTR movements in separate data sources; they describe different stages and must not be added as one stock ledger.
- Load BI sources with paginated authenticated browser queries and invalidate their shared query cache after writes; this preserves existing access policies and avoids row limits.
- Store custom outgoing attributes as validated JSON values keyed by field UUID and persist dashboard definitions in the database; this supports new fields without arbitrary schema changes.
- Keep outgoing weight in kilograms and effluent volume separately; only received MTRs contribute to completed movement totals.
- Historical imported SQL is initial-load data, not a recurring reset; never truncate operational tables to reload a spreadsheet.
