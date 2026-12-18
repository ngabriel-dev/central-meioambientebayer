# Architecture
- Keep app collections and outgoing MTR movements in separate data sources; they describe different stages and must not be added as one stock ledger.
- Load BI sources with paginated authenticated browser queries and invalidate their shared query cache after writes; this preserves existing access policies and avoids row limits.
- Store custom outgoing attributes as validated JSON values keyed by field UUID and persist dashboard definitions in the database; this supports new fields without arbitrary schema changes.
- Keep outgoing weight in kilograms and effluent volume separately; only received MTRs contribute to completed movement totals.
- Historical imported SQL is initial-load data, not a recurring reset; never truncate operational tables to reload a spreadsheet.

- Keep internal FER destination records in destinacao_registros, separate from official MTRs; only received, dated records with official MTR numbers enter general movement totals.
- Replace incineration only through the atomic import_destinacao operation after explicit confirmation; preserve backups and archive earlier records instead of deleting them.
- Deduplicate identical movement lines across official sources, not all lines sharing a manifest; distinct waste lines retain their weights while document counts remain distinct.
- Parse Excel detail rows rather than subtotals or pallet tare, preserve missing dates/FERs as incomplete internal records, and require a mapped preview before import.
- Apply the selected residue topic list only in MTR analytics, matching the residue rather than broad categories; keep the unfiltered ledger available in Saídas.
- Generate movement reports from the shared authenticated BI query, separating official completed MTRs from active internal destination records; export the same filtered rows and summaries shown on screen.
- Package Android through Capacitor as a native shell of the published web app, using the same hosted URL, authentication and Cloud data; browser code must not depend on native APIs.
