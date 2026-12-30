# Childmate staff alerts

Browser notifications work independently of WhatsApp. Alerts identify the school and say that someone opened the website or that an admissions enquiry is ready. They omit visitor names, phone numbers, form answers, page URLs and IP addresses. The staff portal holds the actual records. A public WhatsApp enquiry link opens a draft for a family to send.

## Browser notifications

1. Use a trusted school phone or computer. On iPhone or iPad with iOS or iPadOS 16.4 or later, first add the portal to the Home Screen in Safari and open the saved app.
2. Sign in as staff or an administrator, open Alerts, select Enable on this device and grant the browser permission.
3. Send a browser test to that device. The test uses Web Push only. Check that the notification actually appears. Provider acceptance alone does not establish delivery.
4. Open the public school website in a separate browser and check the visit history. A repeat visit in the same tab within 30 minutes is grouped with the previous visit.
5. Disable notifications before handing a device to anyone else. Revoke site permissions on a shared device.

Keep the portal’s settings table private and include it when migrating databases. It contains the Web Push keys. After rotating keys, unsubscribe and subscribe again on each device. The browser or operating system can delay or suppress delivery. Notifications expire after ten minutes. The server removes old subscriptions when the provider returns 404 or 410.

## Optional WhatsApp service messages

Automatic WhatsApp sending is off at installation. A website visit never opens a WhatsApp conversation. The designated staff member must request these alerts from an authorised, separate Cloud API sender. Use a sender dedicated to this service. Keep the school’s existing receiving number on its current WhatsApp account.

Meta’s ordinary allowance is 1,000 delivered service messages per business phone number per month as of October 2026. Meta says that when no payment method is attached, further service messages stop after the allowance runs out. Other apps and accounts can share a phone number’s allowance. The portal cannot read an exact count of remaining free messages. The safeguards below favour missed WhatsApp alerts over paid delivery. Browser alerts remain available.

### Prepare the sender

- In Meta Business Suite, confirm the school controls a dedicated Cloud API phone and Messaging account. Check that the sending number differs from the staff recipient.
- Check Billing Hub for payment methods or shared credit. Do not use a partner-paid, card-backed or credit-funded account. Confirm there is no separate paid provider agreement. Keep it unfunded. Disable this feature before changing billing.
- For the ordinary free tier, confirm the number is used only by this integration, the current allowance has not been consumed elsewhere, and Meta’s current terms continue to support free service messages without a payment method. Leave the setting off if any of these checks cannot be made.
- Obtain the recipient’s permission for website-open and enquiry alerts. Explain how often they may arrive, how to stop them and how to reach school staff for help.

### Configure the server

Use the host’s private environment settings. Never put access tokens, app secrets or verification codes in source control, chat, a public URL or a browser script.

| Setting | Required value |
| --- | --- |
| WHATSAPP_ACCOUNT_ID | The numeric Messaging account ID, previously called the WABA ID |
| WHATSAPP_PHONE_ID | The Cloud API sender’s numeric phone number ID |
| WHATSAPP_RECIPIENT | One consenting staff recipient with country code, digits only |
| WHATSAPP_APP_SECRET | The Meta app secret |
| WHATSAPP_ACCESS_TOKEN | A valid server token for the approved account with WhatsApp management and messaging permissions |
| WHATSAPP_VERIFY_TOKEN | An independent random secret of at least 16 characters matching the webhook configuration |
| WHATSAPP_NO_BILLING | Set to true only after verifying all billing restrictions above |
| WHATSAPP_FREE_TIER_CONFIRMED | Set to true to allow an ordinary REGULAR account only after the dedicated sender and free allowance checks. Otherwise the server only accepts PAID_EXEMPT accounts |
| WHATSAPP_ENABLED | Set to true last, once the sender and settings are verified |

In Meta’s app settings, connect the HTTPS callback at `/api/whatsapp`, enter the matching verification token and subscribe to the sender account’s `messages` webhook. Keep verification tokens out of application and proxy logs. Use a single service instance to order incoming commands.

### Start, test and stop

1. From the configured staff phone, send **START** to the dedicated sender. The server checks the webhook signature, account, sender, recipient and command timestamp. Wait for the staff portal to show an active opt-in.
2. Open the public website in another browser. In Staff → Alerts, refresh the page and check the visit log and the last alert time in India. “Accepted” means the phone is still unconfirmed. “Delivered” requires a signed delivery or read receipt matching the active sender, account, recipient and latest accepted message. Also check the receiving phone. The dashboard stores only a keyed digest of the last message ID, send time and result in the active consent record. An incompatible account, missing webhook, depleted allowance, rate limit or network error can prevent confirmation.
3. Send a new **START** to request alerts for another window. The integration stops at 23 hours and 55 minutes to allow a margin inside Meta’s 24-hour service window. **STOP** immediately cancels future alerts once processed. Other messages never open or extend the window. A change of app secret, sender, recipient, account or tier confirmation requires fresh opt-in.
4. To switch off WhatsApp entirely, unset WHATSAPP_ENABLED and restart the service.

### Delivery safeguards

Before a send, the server requests the specific Messaging account’s `primary_funding_id`, `service_pricing_policy_info` and sender phone details. A successful query must omit the funding field. Any funding field, even an ambiguous value, blocks delivery. Missing or unknown policy, a near-term policy change, sender mismatch or failed query also blocks delivery. Each text explicitly specifies the verified Messaging account. There are no templates, automatic retries or paid fallbacks.

The database reserves each attempt before sending. The portal allows at most 900 attempts in any rolling 32 days and skips attempts within seven seconds of a previous reservation. The ceiling applies even to exempt accounts. These conservative application limits are tighter than Meta’s ordinary allowance and pair rate limit. They also count failed attempts and do not reset at the calendar month boundary. Migrate the settings table along with all other records. Reconfirm an unused allowance if a sender is recreated or the database is reset.

## Verification and references

Run `node notiftest.js` in the server directory. The tests use temporary keys, a local database and mocked transport. They never send real notifications.

- [Meta pricing and monthly service allowance](https://developers.facebook.com/docs/whatsapp/pricing/)
- [Meta payment method check and explicit Messaging account selection](https://developers.facebook.com/documentation/business-messaging/whatsapp/account-model-evolution/messaging/)
- [WhatsApp opt-in and service window policy](https://business.whatsapp.com/policy)
- [WhatsApp pair rate limits](https://developers.facebook.com/docs/whatsapp/cloud-api/overview/)
- [Notifications for iOS and iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
