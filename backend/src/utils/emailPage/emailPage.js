import { escapeHtml } from '../escapeHtml/escapeHtml.js'

// The part of a photo that is one big button. Where photos are blocked, the alt text stands in its place.
const row = ({ src, alt, link }, background) => `
    <tr><td bgcolor="${background}"><a href="${escapeHtml(link)}" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:20px;line-height:1.5;font-weight:600;color:#1f1a18;"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="480" style="display:block;width:100%;height:auto;border:0;"></a></td></tr>`

// On a phone, Gmail keeps 14 pixels free around an email, which put a frame around the photo.
// So the outer box grows over it on the right. The inner box runs from right to left, so it
// grows over it on the left. Only Gmail puts a <u> before the email, so only Gmail does this.
const TO_THE_EDGES = `
  <style>
    @media (max-width: 480px) {
      u + .body .right, u + .body .left { width: calc(100% + 14px); }
    }
  </style>`

// An email that is one photo, cut into strips, because a picture in an email can only have one
// link. Mail programs only understand old-fashioned pages, so it's a table with the styles
// written on each part. No hidden text for the inbox: Google sees that as a sign of spam.
// `background` should be a colour from the photo, because some mail programs leave a hairline
// between two pictures. The page itself has no colour, so it's dark on a dark phone.
export function emailPage({ title, background, pictures }) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>${TO_THE_EDGES}
</head>
<body class="body" style="margin:0;padding:0;">
  <div class="right" dir="rtl"><div class="left" dir="ltr">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;">${pictures.map(picture => row(picture, background)).join('')}
  </table>
  </td></tr></table>
  </div></div>
</body>
</html>`
}
