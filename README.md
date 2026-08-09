# familyshop

AI Prompt – Build a Professional Shopping & Inventory Management System (Supabase)

Build a modern, secure, responsive web application for managing a shopping business. The system must use Supabase as the backend (Authentication, PostgreSQL Database, Storage, and Realtime). The UI should be clean, fast, mobile-friendly, and suitable for supermarkets, retail shops, wholesalers, and distributors in Ethiopia.

The system must use the Ethiopian Calendar (EC) throughout the entire application. Every date shown, stored, filtered, and reported should use Ethiopian Calendar while still allowing conversion internally if necessary.

User Roles

Admin

Coordinator / Manager

Salesperson

Each role must have different permissions.

1. Dashboard

Create a professional dashboard showing real-time business information.

Display:

Today's Sales

Today's Credit Given

Today's Collections

Monthly Revenue

Monthly Profit

Current Inventory Count

Low Stock Alerts

Out-of-stock Products

Recent Sales

Recent Credit Transactions

Pending Credit Payments

Top Selling Products

Sales Performance

Expense Summary

Notifications

Dashboard should include graphical charts:

Daily Sales

Weekly Sales

Monthly Sales

Sales vs Credit

Product Performance

Revenue Trend

Everything updates in real time.

2. Sales Module

The Sales module must be directly connected with Inventory.

Every sale automatically deducts inventory.

During checkout ask:

Salesperson Name

Customer Name (Optional)

Payment Method

Payment methods:

Cash

Telebirr

CBE Birr

Bank Transfer

POS

Other

Allow:

Barcode scanning

Product search

Quantity editing

Discount

Tax (optional)

Notes

Invoice should include:

Invoice Number

Ethiopian Date

Time

Salesperson

Payment Method

Products

Quantity

Price

Total

Print invoice.

Every completed sale automatically updates:

Dashboard

Reports

Inventory

Daily Revenue

3. Credit (Loan) Module

Credit transactions DO NOT count as Today's Sales.

Instead:

Deduct products from inventory immediately.

Record them as Accounts Receivable.

Required fields:

Customer Name

Phone Number

Address (optional)

Salesperson

Products Taken

Quantity

Total Amount

Paid Amount

Remaining Balance

Due Date (Ethiopian Calendar)

Status

Possible Status:

Active

Partial Paid

Paid

Overdue

Customers may:

Pay partially

Pay fully

Take additional products later

If they take more products:

Add new products to the same credit account.

Increase remaining balance.

Keep complete transaction history.

Payment history must include:

Date

Amount

Remaining Balance

Payment Method

Collected By

Every payment reduces the original balance.

When Due Date expires:

Automatically notify:

Coordinator

Admin

Notifications should appear on dashboard and notification center.

4. Inventory Module

Inventory must manage both:

Shop Inventory

Store/Warehouse Inventory

Display together with filters.

Features:

Product Categories

Brands

Units

Barcode

SKU

Supplier

Buying Price

Selling Price

Profit Margin

Current Stock

Minimum Stock

Maximum Stock

Store Quantity

Shop Quantity

Transfer Between Store and Shop

Stock Adjustment

Damaged Items

Returned Items

Expired Products

Stock Movement History

Inventory Audit Log

Barcode Printing

Search

Filter

Sorting

Inventory should automatically update after:

Sales

Credit

Returns

Purchases

Transfers

Adjustments

Salespersons MUST NOT see:

Buying Price

Inventory Value

Profit

Only Admin and Coordinator can view financial inventory information.

5. Reports (Admin Only)

Only Admin can access Reports.

Reports should support:

Daily

Weekly

Monthly

Yearly

Custom Date Range

Reports include:

Sales Reports

Total Sales

Revenue

Number of Invoices

Average Sale

Payment Method Breakdown

Top Customers

Sales by Salesperson

Sales Trend

Credit Reports

Total Credit Given

Collected Amount

Outstanding Balance

Overdue Accounts

Upcoming Due Dates

Credit Collection Rate

Customers with Highest Debt

Salesperson Credit Ranking

Inventory Reports

Inventory Quantity

Inventory Value

Top 20 Best Selling Products

Top 20 Slow Moving Products

Low Stock Products

Out of Stock Products

Most Profitable Products

Most Returned Products

Damaged Products

Transfer History

Employee Reports

Best Salesperson

Highest Revenue

Highest Number of Sales

Highest Credit Given

Highest Collections

Performance Ranking

Commission Calculation

Financial Reports

Sales Revenue

Expenses

Salary Expenses

Monthly Rent

Utilities

Transportation

Other Expenses

Gross Profit

Net Profit

Pure Profit

Expense Breakdown

Profit Trend

Cash Flow

All reports should support:

Excel Export

PDF Export

Print

Charts

Graphs

Pie Charts

Bar Charts

Line Charts

Expenses Module

Create an Expenses module.

Expense Categories:

Salary

Rent

Electricity

Internet

Transportation

Maintenance

Office Supplies

Marketing

Miscellaneous

Reports should automatically subtract expenses from revenue to calculate:

Pure Profit

Net Profit

Monthly Profit

Yearly Profit

Notifications

Notify Admin and Coordinator when:

Low Stock

Out of Stock

Overdue Credit

Large Sale

Inventory Transfer

Inventory Adjustment

New Expense

Daily Closing Reminder

Search

Global Search across:

Products

Invoices

Customers

Credit Accounts

Suppliers

Salespersons

Expenses

Authentication

Use Supabase Authentication.

Support:

Email Login

Phone Login

Password Reset

Role-based Permissions

Session Management

Audit Logs

Database

Use Supabase PostgreSQL.

Create optimized tables with proper relationships:

Users

Roles

Products

Categories

Inventory

Warehouse

Sales

SaleItems

Customers

CreditAccounts

CreditTransactions

Payments

Expenses

ExpenseCategories

Suppliers

Notifications

Transfers

StockMovements

Reports

AuditLogs

Indexes should be optimized for performance.

UI Requirements

Modern ERP-style interface.

Responsive design.

Desktop

Tablet

Mobile

Dark Mode

Light Mode

Fast loading

Professional animations

Professional dashboard cards

Beautiful charts

Search everywhere

Pagination

Filtering

Sorting

Realtime updates

Security

Role-based access control.

Admin:

Full access.

Coordinator:

Operational management without full financial control.

Salesperson:

Can create sales and credit records, view inventory quantities only, and cannot see buying prices, inventory value, profit reports, or other confidential financial information.

Additional Features

Barcode Scanner

Receipt Printing

Excel Export

PDF Export

Activity Logs

Audit Trail

Automatic Backups

Real-time Synchronization

Offline Support with Sync

Multi-device Login

Ethiopian Calendar Everywhere

Currency: Ethiopian Birr (ETB)

Clean, professional, production-ready architecture with reusable components, modular code, and scalability for future expansion to multiple branches.     build just front end now, dont connect with any database, mostly dont connect with lovable cloud

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/73ed9962-e43f-4983-97f6-fabab0416584).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
