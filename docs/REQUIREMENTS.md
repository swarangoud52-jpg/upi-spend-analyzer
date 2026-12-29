# Requirements

Web app that shows where money goes, from a bank statement CSV.

## Features
1. Upload a CSV, or "Try with sample data" (public/sample-data/sample.csv).
2. Detect date, description, debit and credit columns; allow manual mapping. Support DD/MM/YYYY, DD-MM-YY and amounts like 1,23,456.78.
3. Extract the merchant or payee from UPI descriptions.
4. Categories: Food, Travel, Bills, Shopping, Transfers, Other. Keyword rules are editable.
5. Flag recurring payments, possible duplicates and unusually large expenses, with a reason.
6. Dashboard: totals, category chart, monthly trend, top merchants, searchable table.
7. Export categorized data as CSV.

## Quality
- Clear messages for empty files, missing columns and bad rows.
- Mobile-friendly, with dark mode.
- Protect the CSV export against formula injection.
