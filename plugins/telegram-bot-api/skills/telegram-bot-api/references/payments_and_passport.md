# Telegram Payments, Invoices & Passport Architecture

This document details the Telegram Payments 2.0 API, Stars vs Fiat invoice configurations, checkout lifecycles, and Telegram Passport identity verification.

---

## 1. Telegram Payments 2.0 Lifecycle

Telegram Payments allows bots to accept payments for physical goods, digital subscriptions, or services natively inside any chat without leaving Telegram.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant TG as Telegram Client
    participant Bot as Bot Webhook
    participant Stripe as Payment Provider

    Bot->>TG: sendInvoice(chat_id, currency="USD", prices=[...], provider_token="...")
    TG-->>User: Displays native invoice card with Pay button
    User->>TG: Taps Pay, selects payment method
    
    opt If physical goods (is_flexible=true)
        TG->>Bot: Update { shipping_query: { id, shipping_address } }
        Bot->>TG: answerShippingQuery(ok=true, shipping_options=[...])
        TG-->>User: Prompts user to pick shipping option
    end

    User->>TG: Confirms payment
    TG->>Bot: Update { pre_checkout_query: { id, total_amount, order_info } }
    Note over Bot: Bot verifies stock & availability within 10 seconds!
    Bot->>TG: answerPreCheckoutQuery(ok=true)
    TG->>Stripe: Charges card/wallet
    TG->>Bot: Update { message: { successful_payment: { charge_id, total_amount } } }
    Bot->>TG: sendMessage("Thank you! Your order is confirmed.")
```

---

## 2. Invoices Specification (`sendInvoice` & `createInvoiceLink`)

### 2.1 The Two Currency Tracks:

| Feature | Telegram Stars (`XTR`) | Fiat Currencies (`USD`, `EUR`, `AED`, etc.) |
| :--- | :--- | :--- |
| **`currency`** | Strictly `"XTR"` | 3-letter ISO-4217 code (e.g. `"USD"`, `"AED"`) |
| **`provider_token`** | **MUST BE OMITTED** | Required (obtained from `@BotFather` via Stripe, Payme, etc.) |
| **In-App Compliance** | 100% compliant with Apple App Store & Google Play digital goods rules | Physical goods and real-world services only |
| **Refunds** | Native `refundStarPayment` | Handled through the third-party payment provider dashboard |

### 2.2 Invoice Parameters:
- `title` (String, 1-32 chars): Product name.
- `description` (String, 1-255 chars): Product description.
- `payload` (String, 1-128 bytes): Bot-internal tracking payload (never displayed to user).
- `prices` (Array of `LabeledPrice`): Line items with label and amount in smallest units (cents/stars).
- `max_tip_amount` & `suggested_tip_amounts`: Enables tip selection.
- `is_flexible` (Boolean): Set `true` if final price depends on shipping option.

---

## 3. Two-Phase Pre-Checkout Handshake

To prevent double-spending and ensure stock availability:

1. **Phase 1: `pre_checkout_query`**:
   - Telegram delivers a `pre_checkout_query` update containing customer info, order details, and currency amount.
   - The bot has **10 seconds** to respond via `answerPreCheckoutQuery`:
     ```json
     {
       "pre_checkout_query_id": "query_10829",
       "ok": true
     }
     ```
   - If stock is exhausted, return `ok: false` with a descriptive `error_message` shown directly to the user.

2. **Phase 2: `successful_payment`**:
   - Sent as a service message in `Message.successful_payment`.
   - Contains `telegram_payment_charge_id` and `provider_payment_charge_id`.
   - The bot fulfills the order and delivers digital goods/receipts.

---

## 4. Telegram Passport Architecture & KYC Verification

Telegram Passport provides end-to-end encrypted identity verification for services requiring KYC (Know Your Customer) or real-world ID checks.

### 4.1 Cryptographic Data Flow & Decryption Pipeline
When a user shares their passport data, Telegram delivers a `Message.passport_data` object containing `PassportData`:

1. **`credentials` (`EncryptedCredentials`)**:
   - `secret`: Base64-encoded encrypted secret. The bot decrypts `secret` using its **private RSA key** (PKCS#1 v1.5 padding).
   - `data`: Base64-encoded payload containing individual data hashes and AES keys/IVs for each element.
   - `hash`: Base64-encoded SHA-256 hash used to authenticate the decrypted `data`.
2. **`data` (`Array of EncryptedPassportElement`)**:
   - Each element (e.g. passport scan, selfie) is decrypted using **AES-256-CBC** with the secret and IV derived from the decrypted credentials payload.
   - Integrity is validated by computing `SHA-256(decrypted_bytes)` and matching it against the element's reported `hash`.

### 4.2 The 13 Supported Passport Element Types
- **Personal Identity**: `"personal_details"`, `"passport"`, `"driver_license"`, `"identity_card"`, `"internal_passport"`.
- **Address & Residence**: `"address"`, `"utility_bill"`, `"bank_statement"`, `"rental_agreement"`, `"passport_registration"`, `"temporary_registration"`.
- **Direct Contacts**: `"phone_number"`, `"email"`.

### 4.3 Error Reporting (`setPassportDataErrors`)
If a submitted document is blurry, expired, or invalid, the bot calls `setPassportDataErrors(user_id, errors)` to block submission until the user fixes the exact flagged issue.

#### The 9 `PassportElementError` Variants:
| Error Variant | Targeted Element Component | Action Required from User |
| :--- | :--- | :--- |
| `PassportElementErrorDataField` | Specific text field (e.g. birthday, name) | Edit the corrupted text field in Telegram. |
| `PassportElementErrorFrontSide` | Front scan of ID or document | Upload a sharper, uncropped front photo. |
| `PassportElementErrorReverseSide` | Back side of driver's license or ID card | Re-take photo of reverse side. |
| `PassportElementErrorSelfie` | Selfie photo holding ID document | Re-take selfie with clearly visible face & document. |
| `PassportElementErrorFile` | Single document file (e.g. PDF statement) | Replace the unreadable document file. |
| `PassportElementErrorFiles` | Group of document files | Re-upload files without missing pages. |
| `PassportElementErrorTranslationFile` | Single certified translation scan | Upload certified translation. |
| `PassportElementErrorTranslationFiles`| Multiple certified translation scans | Upload all missing translation pages. |
| `PassportElementErrorUnspecified` | Unspecified element identified by `element_hash` | Generic issue explained via custom message string. |
