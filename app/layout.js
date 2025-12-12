export const metadata = {
  title: "SmartEmailSender",
  description: "Send emails from a Google Sheet via Resend",
};

import "./globals.css";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.svg" />
      </head>
      <body>
        <div className="container">
          <h1>SmartEmailSender</h1>
          {children}
        </div>
      </body>
    </html>
  );
}
