# SmartEmailSender

A Next.js 14 (App Router) app to send rich emails via Resend using recipients from a public Google Sheet (CSV export). No database; all state is in-session.

## Features

- Connect a public Google Sheet (Published to web) and auto-suggest an email column.
- Manual column override and inline validation warning for non-email values.
- Rich email editor with TipTap (bold, italic, underline, lists, links) and edit/preview modes.
- Template variables like `{{first_name}}` replaced from other columns.
- Mandatory unsubscribe link appended automatically to each email.
- Server-side email validation, invalid addresses skipped and reported.
- Batch sending with delays; live UI logs and final summary.

## Tech

- Next.js 14 (App Router)
- TipTap: `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-link`, `@tiptap/extension-underline`
- CSV parsing: `papaparse`
- Email: `resend`
- Validation: `validator`

## Setup

1. Copy `.env.example` to `.env.local` and set your values:

```
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_DOMAIN=newsletter@your-verified-domain.com
```

2. Install dependencies:

```
npm install
```

3. Run dev server:

```
npm run dev
```

4. Open http://localhost:3000

## Usage

1. Step 1 (Connect Sheet): Paste a public Google Sheets link. The app will fetch CSV and suggest the email column. You can override the selection. A preview of the first rows is shown and a warning appears if non-email values are detected.
2. Step 2 (Compose): Set From Name, Subject, Unsubscribe link (required), and compose the message in the editor. You can include variables like `{{first_name}}` if a `first_name` header exists.
3. Step 3 (Review & Send): Review the final HTML preview and start sending. The UI logs progress and results.
4. Step 4 (Result): See a summary of successes, failures, and skipped invalid addresses. Data clears when the page is refreshed.

## Notes

- The Google Sheet must be publicly accessible via CSV export or "Published to web".
- Ensure your Resend domain/sender is verified; otherwise emails will fail to send.
- Rate limits vary; adjust batch size and delays in the UI logic if needed.
