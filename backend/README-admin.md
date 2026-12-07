# Admin control center setup

The admin portal uses PHP sessions and MySQL-backed roles. The React route guard is for navigation only; the PHP endpoints enforce role and permission checks.

## Database and configuration

1. Create the `enterprise_portal` database and an application database user with only the required schema permissions.
2. Set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` in the PHP/Apache process environment. Do not commit credentials.
3. Apply `migrations/001_admin_control_center.sql`, `migrations/002_admin_marketplace_governance.sql`, `migrations/003_admin_platform_finance.sql`, `migrations/004_storefront_customers_content.sql`, then `migrations/005_customer_review_limit.sql`.
4. Set `ADMIN_ALLOWED_ORIGIN` to the exact browser origin that serves the frontend. Production must use HTTPS.
5. Set the frontend `VITE_API_BASE_URL` to the PHP API base URL and rebuild the frontend.

For local development, run the PHP API from the repository root in a separate terminal:

```powershell
$env:SUPERAPP_BRIDGE_TOKEN = '<same random secret configured in SuperApp backend .env>'
php -S 127.0.0.1:8000 -t backend
```

The Vite development server proxies `/api` to this PHP server, avoiding cross-origin browser requests. Keep both dev servers running.

For example, from PowerShell after setting the database variables in the server environment:

```powershell
& $env:ComSpec /c 'mysql -u %DB_USER% -p %DB_NAME% < backend\migrations\001_admin_control_center.sql'
& $env:ComSpec /c 'mysql -u %DB_USER% -p %DB_NAME% < backend\migrations\002_admin_marketplace_governance.sql'
& $env:ComSpec /c 'mysql -u %DB_USER% -p %DB_NAME% < backend\migrations\003_admin_platform_finance.sql'
& $env:ComSpec /c 'mysql -u %DB_USER% -p %DB_NAME% < backend\migrations\004_storefront_customers_content.sql'
& $env:ComSpec /c 'mysql -u %DB_USER% -p %DB_NAME% < backend\migrations\005_customer_review_limit.sql'
```

Set `PAYMENT_SECRET_ENCRYPTION_KEY` in the PHP server environment to a random secret of at least 32 characters before saving payment gateway credentials. Keep this key outside the repository and back it up securely; gateway credentials cannot be decrypted if it is lost or changed.

## Create the owner account

Set `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD` (16-72 bytes), and optionally `SUPER_ADMIN_NAME` in the PHP CLI environment, then run:

```powershell
php backend\bin\create-super-admin.php
```

To enter the password without putting it in shell history:

```powershell
$env:SUPER_ADMIN_EMAIL = Read-Host 'Owner email'
$securePassword = Read-Host 'Owner password (16-72 characters)' -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
try {
    $env:SUPER_ADMIN_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    php backend\bin\create-super-admin.php
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    $securePassword.Dispose()
    Remove-Item Env:\SUPER_ADMIN_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:\SUPER_ADMIN_EMAIL -ErrorAction SilentlyContinue
}
```

The bootstrap is CLI-only, refuses to create a second super administrator, hashes the password, and does not provide a default credential. Remove `SUPER_ADMIN_PASSWORD` from the parent shell environment after bootstrapping. Admin sign-in is at `/owner-console`; it is not linked from the storefront. This unlisted route is not a substitute for authentication; admin pages still require a valid owner or staff session.

The sign-in form uses standard browser username/password autocomplete hints. After a successful sign-in, a compatible browser may offer to save credentials according to its own password-manager settings; the frontend does not persist the password.

Super administrators bypass staff permissions. Staff accounts can only receive the growth, seller, shipping, and inventory view permissions. Staff cannot create other staff, change commissions, manage API keys, or view audit logs.

## Current integration limits

- API keys are randomly generated, stored as hashes, shown once, and can be revoked. Existing product, shipping, and payment endpoints do not yet authenticate with them.
- Commission changes persist as the marketplace default but do not alter the preview commission calculator or seller payouts until those systems use the setting.
- The growth, seller, shipping, and inventory pages still contain preview data; protecting the routes does not make those data sources live.
- Shopping sales/seller metrics and social-app wallet, call-server, and API-latency metrics are explicitly marked as not connected in the admin API. This repository has no order/seller store or social-app telemetry integration to query yet, so the dashboard shows blanks rather than sample values.
- Category commission values and shoppable-tag limits are stored as admin settings but are not yet enforced by seller payouts or the social-post API. KYC and dispute queues need seller/order services to create cases; KYC document references need a secure document viewer. Dispute decisions are audited records only and do not issue refunds. Business-page badge changes are not yet synced to the social app.
- Audit entries cover admin authentication and changes made through the control-center APIs, not every customer action in the storefront.
- The Super App & Finance section stores escrow release policy, payout review thresholds and caps, feature switches, and moderation rules with admin audit records. This repository does not yet include escrow/payout execution, payment-provider checkout adapters or webhooks, Pinterest/Live Snaps/call services, or an AI moderation pipeline. Those policies do not move money or enforce app behavior until the corresponding services consume them.
- Payment gateway credentials are encrypted at rest with `PAYMENT_SECRET_ENCRYPTION_KEY`. The UI never reads the stored credential back. Enabling a gateway here only stages configuration; it does not activate checkout.
- The SuperApp server can read a whitelisted catalog through the existing public products API. Its payment-method bridge (`api/mobile-payment-methods.php`) requires a shared `SUPERAPP_BRIDGE_TOKEN` of at least 32 characters and returns only provider names, currencies, and admin-enabled flags. It never returns gateway credentials; checkout and customer wallet balances remain unavailable until separate ledger and provider integrations exist.
- Storefront customer sessions use a separate HttpOnly, SameSite=Lax cookie and CSRF token. Set `CUSTOMER_ALLOWED_ORIGINS` to the exact comma-separated frontend origins and `CUSTOMER_SESSION_SAVE_PATH` to a private, writable session directory in production. Apply migrations 004 and 005 before enabling customer sign-in, booking requests, or reviews. Customer email verification and email delivery are not implemented yet.
- Booking requests are saved to MySQL and visible to super administrators at `/admin/storefront-requests`. A request is not a confirmed appointment; staff must confirm it. Customer reviews require sign-in, remain private while pending, and appear publicly only after a super administrator approves them.
- The storefront product listing and detail pages now read the `products` database table as the authoritative catalog; prices are stored and displayed in ETB, and stock is shown from that table. Before creating orders, add a server-side order bridge with stock revalidation/reservation and connect a payment provider with checkout and webhook handling. No provider checkout adapter is enabled, so the payment UI remains disabled.
