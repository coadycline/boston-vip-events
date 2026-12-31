# Sending an email

## The quick way

1. Open the builder (`builder/index.html`, or the private link you were given).
2. Pick a campaign, edit it, and check the phone and desktop previews.
3. Under **Export**, choose your email platform. This puts in the right unsubscribe, preferences and first-name tags.
4. Fix anything marked ✕, then **Copy HTML**.
5. Paste it into your platform using the steps below. Paste the subject line and preview text into their own boxes.
6. Send yourself a test and work through [the checklist](pre-send-checklist.md).

Prefer files? `templates/<platform>/` holds all nine designs, ready for each platform. Matching plain text is in `text/<platform>/`.

## Platform steps

Menus move around, so look for the nearest match.

| Platform | Where to paste the HTML | Know before you send |
|---|---|---|
| **Mailchimp** | Content > Email templates > Create > Code your own > Paste in code | First-name fallbacks don't work in subject lines or test emails. Set a default for FNAME in your audience settings. |
| **Brevo** | Campaigns > Create > Email > Design > Code your own > Paste your code | No address tag exists, so type your address in the builder. "Manage email preferences" needs an update-profile form in your account. |
| **HubSpot** | Content > Design Manager > New file > HTML + HubL > Email, then create an email from it | Needs a plan that includes Design Manager. Your address comes from email footer settings. |
| **Klaviyo** | Content > Templates > Create > Code your own (HTML) | The address comes from your organization settings. |
| **Resend Broadcasts** | Broadcasts > Create > HTML | Type your address in the builder. Resend has no preferences page or browser view, so those links are left out. |
| **Anything else** | Choose **Generic** | Replace `{{first_name}}`, `{{unsubscribe_url}}`, `{{preferences_url}}`, `{{browser_url}}` and `{{mailing_address}}`. |

**Your website's admin page** sends its own simpler email and has no box for pasted HTML, so these designs can't go through it today. It also keeps its own unsubscribe list. If you send from another platform, import only people who are still subscribed, and carry unsubscribes back.

## How the merge tags were confirmed

The unsubscribe tags for all five platforms, plus the Mailchimp, Brevo and Klaviyo preferences tags, the Brevo and Resend first-name fallbacks, HubSpot's browser link and Klaviyo's address tag, matched published documentation in December 2026. These weren't confirmed that way, so look at them in your first test: Mailchimp's address tag (`LIST:ADDRESSLINE`), HubSpot's city, state and ZIP tags, and Klaviyo's `web_view_link`.

## Photos

Every photo in the templates loads from seatstosuites.com today. Some are WebP files, which Outlook for Windows can't show, so Outlook gets a JPG in its place (and no portrait of Coady).

To give everyone the same photos and show the gold ticket crest in the header:

1. Upload everything in `assets/images/` to one public folder. A folder such as `seatstosuites.com/email/` works well.
2. Paste that folder's link into **Photo hosting** in the builder, or into `settings.mjs`.

Email platforms that rename uploaded files won't work as the folder. For those, paste single photo links in the builder.

## Changing the templates themselves

Edit `src/brand.mjs` (contacts, colors, photos), `src/campaigns.mjs` (words, events) or `settings.mjs` (address), then:

```bash
npm run build
```

```bash
npm run check
```

You need Node 20 or later. There's nothing to install.
