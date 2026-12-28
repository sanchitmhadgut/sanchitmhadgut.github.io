# Sanchit Mhadgut — Portfolio

Responsive HTML/CSS/JavaScript portfolio with a Node.js contact email API. Node 22+ is required; there are no runtime npm dependencies.

## Live GitHub Pages contact form

The website now submits directly to `https://formsubmit.co/sanchitmhadgut11@gmail.com`. FormSubmit provides the hosted email backend; GitHub Pages cannot run `server.js`. No Resend key or Node host is needed for this default mode. The service handles a spam check and shows its confirmation page after submission.

**One-time activation:** submit the published form, check `sanchitmhadgut11@gmail.com` (including Spam) for the FormSubmit activation email, and confirm the form. Then submit another message to verify delivery. Until activation is complete, email delivery is not ready. See [FormSubmit setup](https://formsubmit.co/).

The form sends the visitor's name, email and message to FormSubmit for delivery to this inbox. The visitor's email is used for replies. The destination is configured in the form action and `assets/config.js`. Never put email passwords or API secrets in frontend files.

The instructions below describe the **optional self-hosted Node/Resend backend**, not the default GitHub Pages setup. To use it, change `CONTACT_ENDPOINT` in `assets/config.js` to its `/api/contact` URL (or an empty string when the Node server hosts the page).

## Run locally

1. Copy `.env.example` to `.env`.
2. Set `RESEND_API_KEY`, `CONTACT_FROM` (a sender on your verified domain), and `CONTACT_TO`.
3. Set `CONTACT_ENDPOINT` in `assets/config.js` to an empty string to use the local API, then run `npm start` and visit `http://localhost:3000`.
4. Run `npm test` for API integration tests. Tests mock email delivery and send no real emails.

The form returns an unavailable message until email credentials are configured. It never claims delivery when configuration is absent or the provider rejects the request. A successful response means Resend accepted the email, not that it reached the inbox.

## Deployment

### Keep the website on GitHub Pages

GitHub Pages serves the frontend only. Deploy `server.js` separately to a Node 22+ host with start command `npm start` and the environment variables above. Set `ALLOWED_ORIGINS` to `https://sanchitmhadgut.github.io` (plus any custom domain, comma separated). Set `window.CONTACT_ENDPOINT` in `assets/config.js` to `https://YOUR-BACKEND-HOST/api/contact` and publish the frontend through your existing Pages workflow. The API requires HTTPS in production.

### Host everything together

Deploy this repository to a Node 22+ host, use `npm start`, configure the email environment variables, and add the public site origin to `ALLOWED_ORIGINS`. Leave `assets/config.js` empty as provided so submissions use `/api/contact` on the same host. The server serves only `index.html`, `assets/` and `images/`.

The contact API uses the [Resend email API](https://resend.com/docs/api-reference/emails/send-email). Keep the API key in the host's secret environment settings, never in frontend JavaScript or Git. `.env` files are ignored.

## Contact protections and limits

The API validates input, limits request size, includes a honeypot, allows only configured browser origins, and limits each socket IP to five attempts per ten minutes. Rate limits are in memory and reset on restart. Behind a reverse proxy, visitors may share a socket IP; configure a trusted platform-level rate limiter before a public launch. Multiple instances need a shared rate limiter. CORS alone does not prevent non-browser spam.

In Node/Resend mode, no visitor messages are stored locally. Submitted name, email and message are sent to Resend for delivery to `CONTACT_TO`, which defaults to `sanchitmhadgut11@gmail.com` when omitted. The visitor email is set as `reply_to`; the recipient cannot be chosen by the visitor.

## Content sources

Updated from `D:\JobMaterial\Resume\Sanchit_Resume.pdf` (latest general resume, December 2026), compared with the six other resume variants in that folder. The latest resume takes precedence for dates and language level. Earlier variants supply the ATM controller, educational robotics and STEM teaching details.

Nordic certifications were checked against the public [LinkedIn profile](https://de.linkedin.com/in/sanchit-mhadgut-143193220/). Direct LinkedIn access was blocked; public indexed profile content was accessible. Existing project descriptions were preserved and edited for clarity. The website displays curated project descriptions only, with a profile link to GitHub; no repositories are fetched or listed automatically.

The resume PDFs are content sources only and are not included in the website. Content edits belong in `index.html`; styles in `assets/style.css`; interactions in `assets/app.js`.

Experience descriptions also incorporate owner-provided details about gas-sensor firmware, benchmarking, robotic-hand sensor fusion, industrial and railway systems, Raspberry Pi audio products, 500 educational robotics boards, and professional Adobe editing skills.
