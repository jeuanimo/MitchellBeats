# Stripe Integration (Mitchell Beats)

This document covers the current Stripe purchase flow in the Django backend.

## License tiers

Each beat supports multiple license tiers via `License.tier`:

- `basic`
- `premium`
- `exclusive`

For `exclusive` licenses, checkout is blocked if a paid exclusive purchase already exists.

## Environment variables

Add these in `backend/.env`:

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PLATFORM_FEE_BPS=0
```

- `STRIPE_PLATFORM_FEE_BPS` is used to compute fee/payout records now.
- Actual Stripe Connect transfer split is left as a future feature.

## Endpoints

Base path: `/api/beats/`

### 1) Create checkout session

`POST /api/beats/payments/checkout-session/`

Request body:

```json
{
  "beat_id": 1,
  "license_tier": "premium",
  "success_url": "http://localhost:3000/checkout/success?session_id={CHECKOUT_SESSION_ID}",
  "cancel_url": "http://localhost:3000/checkout/cancel"
}
```

Response:

```json
{
  "checkout_session_id": "cs_test_...",
  "checkout_url": "https://checkout.stripe.com/c/pay/...",
  "order_id": 14
}
```

### 2) Stripe webhook

`POST /api/beats/payments/webhook/`

Handled events:

- `checkout.session.completed` → marks order `paid`
- `checkout.session.expired` → marks order `failed`
- `checkout.session.async_payment_failed` → marks order `failed`

### 3) Download purchased beat

`POST /api/beats/payments/download/`

Request body:

```json
{
  "beat_id": 1,
  "license_tier": "premium"
}
```

Response:

```json
{
  "order_id": 14,
  "beat_id": 1,
  "license_tier": "premium",
  "download_url": "https://...signed-url..."
}
```

Access is granted only when the user has a paid order for the beat/license.

## Data model notes

`Order` now stores:

- Stripe checkout/payment intent IDs
- fee/payout snapshots (`platform_fee_amount`, `seller_payout_amount`)
- `paid_at`
- `download_count`

This acts as the purchase ledger for auditing and fulfillment.

## Stripe CLI local webhook test

```bash
stripe listen --forward-to localhost:8000/api/beats/payments/webhook/
```

Use the shown signing secret for `STRIPE_WEBHOOK_SECRET`.

## Future split payments (platform fees)

Planned enhancement with Stripe Connect:

- Store producer connected account ID
- Send `payment_intent_data.transfer_data.destination`
- Send `payment_intent_data.application_fee_amount`

The current code already calculates fee/payout values and places metadata to support that transition.
