# Childmate staff alerts

The school can use browser notifications without a WhatsApp Business account. Each alert says that someone opened the school website or that an admissions enquiry is ready. The notification contains no family names, phone numbers, form answers, links, IP addresses or page locations. Staff open the portal to review enquiries. The school’s public WhatsApp contact link works independently.

## Turn on browser notifications

1. The portal generates Web Push keys in the database on first startup. Keep its settings table private and include it when migrating. The public site URL is used as the notification sender’s contact.
2. Sign in on a trusted school device and choose Alerts, then Enable on this device.
3. Open the staff portal over HTTPS and sign in on the school’s device. On iPhone or iPad running iOS or iPadOS 16.4 or later, use Share → Add to Home Screen and launch the saved app. Enable notifications in the portal, then allow them in the browser or operating system.
4. Repeat only on trusted staff devices. Disable notifications and revoke site permissions before handing a device to someone else. If you rotate the keys, unsubscribe and subscribe again on each device.

A browser or operating system can delay or suppress an alert. Push alerts expire after ten minutes. The server drops expired subscriptions when the provider returns 404 or 410. Check the portal for missed enquiries.

## Optional WhatsApp alerts

**Leave this integration off unless the school qualifies.** Meta’s service window alone does not guarantee no charges. The integration only accepts accounts whose current service policy is `PAID_EXEMPT`. It skips ordinary accounts even if they might have some free quota. The school should keep using browser notifications if Meta cannot confirm exempt status.

Use a dedicated Cloud API sender, separate from the staff member who will receive alerts. Do not move the school’s existing WhatsApp number to the API for this setup. Verify in Meta’s billing settings that there is no payment method, credit line or paid partner arrangement. The server cannot inspect those arrangements. Set these environment variables only after verification.

| Server setting | Value |
| --- | --- |
| `WHATSAPP_ACCOUNT_ID` | The numeric WhatsApp Business Account ID |
| `WHATSAPP_PHONE_ID` | The Cloud API sender’s phone number ID |
| `WHATSAPP_RECIPIENT` | One consenting staff member’s WhatsApp number with country code, digits only |
| `WHATSAPP_APP_SECRET` | The Meta app secret |
| `WHATSAPP_ACCESS_TOKEN` | A server token with the required WhatsApp management and messaging permissions |
| `WHATSAPP_VERIFY_TOKEN` | An independent random secret, at least 16 characters, matching the webhook setting |
| `WHATSAPP_NO_BILLING` | Set to `true` only after confirming the billing restrictions above |
| `WHATSAPP_ENABLED` | Set to `true` to enable the webhook and delivery checks |

In the Meta app, connect the HTTPS callback at `/api/whatsapp`, enter the verification token and subscribe to the `messages` field for the sender’s account. Keep verification tokens out of proxy and application logs. Use a single server instance so that incoming commands are processed in order.

The designated recipient sends **START** to the dedicated sender. Alerts stop after 23 hours and 55 minutes unless the recipient sends another START. **STOP** cancels alerts. Other messages never open or extend the window. The server verifies the webhook signature against the original request bytes, matches the account, sender and recipient, and stores only a keyed identifier, command timestamp and consent flag. Changing the app secret, account, sender or recipient requires fresh consent.

Before each attempted send, the server checks the current sender and free service policy with Meta. Missing information, an upcoming policy expiry within 24 hours, or a failed check prevents sending. There are no templates, paid fallbacks or automatic retries. Provider acceptance does not guarantee delivery. To disable the integration, unset `WHATSAPP_ENABLED` and restart the server.

## Verification and references

Run `node notiftest.js` in the server directory. These tests use temporary keys and mocked delivery, DNS and Meta calls. They send no real notifications.

- [Web Push for Node.js](https://github.com/web-push-libs/web-push/blob/master/README.md)
- [WebKit on iPhone and iPad notifications](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
- [WhatsApp service messages](https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages/)
- [WhatsApp pricing and account exemptions](https://developers.facebook.com/docs/whatsapp/pricing/)
- [Meta webhook verification](https://developers.facebook.com/docs/graph-api/webhooks/getting-started)
