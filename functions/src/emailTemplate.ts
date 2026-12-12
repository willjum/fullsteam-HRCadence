// HrCadence Pulse email template (Astra design, 2026-12-12) — VERBATIM from
// the delivered HrCadence.html; do not hand-edit markup here. Rendered with
// Handlebars (escaping ON). Slots: subject_context, intro, territory, type,
// month, submitted_by, status, quote_label?, quote_text?, cta_label, cta_url,
// urgent (boolean), pulse_base_url (HTTPS dir, no trailing slash).
export const PULSE_EMAIL_TEMPLATE = `<!doctype html>
<html lang="en" dir="ltr" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="x-apple-disable-message-reformatting">
  <meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no">
  <title>{{subject_context}} · HrCadence</title>
  <!--[if mso]>
    <xml>
      <o:OfficeDocumentSettings>
        <o:AllowPNG/>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  <![endif]-->
</head>
<!--
  HrCadence / Full Steam Staffing / HR Territory Updates
  Render with Handlebars before sending. Pass plain text and a verified absolute
  HTTPS dashboard URL in cta_url. Keep HTML escaping enabled.

  Fields    •  subject_context, intro, territory, type, month, submitted_by,
               status, cta_label, cta_url
  Standard  •  Omit urgent or pass the boolean false.
  Urgent    •  Pass the boolean true. Use "URGENT FLAG" for subject_context
               and lead the actual email subject with [URGENT].
  Motion    •  Set pulse_base_url to the HTTPS directory containing both GIFs
               with no trailing slash. Omit it to render the static HTML mark.
               Only one image is requested. Do not use a URL tied to a recipient.
  Quote     •  Omit quote_text to drop the whole inset, including its spacing.
               quote_label is optional. Supply the CTA label without an arrow.

  #1C1217 standard masthead and CTA   #E8707B wordmark, pulse and accents
  #AA1B3C escalation and urgent CTA    #FDF5F5 quoted note   #F0E4E5 rules
  #FFFEFD paper    #F7F5F4 canvas    #6F6368 secondary text
-->
<body style="margin:0; padding:0; width:100%; background-color:#F7F5F4; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; color:#1C1217;">
  <div aria-hidden="true" style="display:none; font-size:1px; line-height:1px; max-height:0; max-width:0; overflow:hidden; opacity:0; mso-hide:all;">{{#if urgent}}URGENT · Review this territory flag in HrCadence.{{else}}{{subject_context}} · View this territory update in HrCadence.{{/if}}
    &zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
    &zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
    &zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;
  </div>
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" bgcolor="#F7F5F4" style="border-collapse:separate; border-spacing:0; mso-table-lspace:0pt; mso-table-rspace:0pt; width:100%; background-color:#F7F5F4;">
    <tr>
      <td align="center" valign="top" style="padding:32px 3% 30px; mso-padding-alt:32px 0 30px 0;">
        <!--[if mso]>
        <table role="presentation" width="620" align="center" border="0" cellpadding="0" cellspacing="0" style="width:620px;"><tr><td>
        <![endif]-->
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" align="center" style="border-collapse:separate; border-spacing:0; mso-table-lspace:0pt; mso-table-rspace:0pt; width:100%; table-layout:fixed; max-width:620px; margin:0 auto;">
          <!-- Masthead -->
          <tr>
            <td align="left" bgcolor="{{#if urgent}}#AA1B3C{{else}}#1C1217{{/if}}" style="padding:24px 6.45% 33px; mso-padding-alt:24px 40px 33px 40px; border-radius:18px 18px 0 0; color:#FFF9F8; background-color:#1C1217;{{#if urgent}} background-color:#AA1B3C;{{/if}}">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="border-collapse:separate; border-spacing:0; mso-table-lspace:0pt; mso-table-rspace:0pt; width:100%;">
                <tr>
                  <td valign="middle" align="left" style="padding:0; font-family:'Space Grotesk', 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:24px; line-height:28px; letter-spacing:-1px; font-weight:700; color:#FFF9F8;">
                    <span style="color:#E8707B;{{#if urgent}} color:#FFD7DC;{{/if}}">Hr</span>Cadence
                    <div style="padding-top:2px; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-weight:400; font-size:12px; line-height:17px; letter-spacing:0.1px; color:#D1BFC6;{{#if urgent}} color:#FFE4E6;{{/if}}">HR Territory Updates</div>
                  </td>
                  <td width="43%" height="60" align="right" valign="middle" style="padding:0; width:43%; height:60px; line-height:0; font-size:0;">
                    <!-- Monthly pulse. Pass the HTTPS directory without a trailing slash for motion. -->
                    <!--{{#if pulse_base_url}}-->
                    <img role="presentation" alt="" width="124" height="60" border="0"
                         src="{{pulse_base_url}}/pulse-{{#if urgent}}urgent{{else}}standard{{/if}}.gif"
                         style="display:block; width:124px; max-width:100%; height:auto; margin-left:auto; border:0; outline:none; text-decoration:none;">
                    <!--{{else}}-->
                    <!--[if mso]><table role="presentation" width="124" align="right" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
                    <table role="presentation" aria-hidden="true" width="124" border="0" cellspacing="0" cellpadding="0" align="right" style="border-spacing:0; mso-table-lspace:0pt; mso-table-rspace:0pt; width:100%; max-width:124px; table-layout:fixed;">
                      <tr>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:2px; background-color:#98505D; font-size:1px; mso-line-height-rule:exactly; line-height:2px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:4px; background-color:#B95D6B; font-size:1px; mso-line-height-rule:exactly; line-height:4px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:6px; background-color:#E8707B; font-size:1px; mso-line-height-rule:exactly; line-height:6px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:10px; background-color:#E8707B; font-size:1px; mso-line-height-rule:exactly; line-height:10px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:5px; background-color:#E8707B; font-size:1px; mso-line-height-rule:exactly; line-height:5px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:3px; background-color:#B95D6B; font-size:1px; mso-line-height-rule:exactly; line-height:3px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:9px; background-color:#E8707B; font-size:1px; mso-line-height-rule:exactly; line-height:9px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:18px; background-color:#F28792; font-size:1px; mso-line-height-rule:exactly; line-height:18px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:10px; background-color:#E8707B; font-size:1px; mso-line-height-rule:exactly; line-height:10px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:6px; background-color:#E8707B; font-size:1px; mso-line-height-rule:exactly; line-height:6px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:15px; background-color:#F28792; font-size:1px; mso-line-height-rule:exactly; line-height:15px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:32px; background-color:#FFA6AC; font-size:1px; mso-line-height-rule:exactly; line-height:32px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:46px; background-color:#FFA6AC; font-size:1px; mso-line-height-rule:exactly; line-height:46px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:26px; background-color:#FFA6AC; font-size:1px; mso-line-height-rule:exactly; line-height:26px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:12px; background-color:#F28792; font-size:1px; mso-line-height-rule:exactly; line-height:12px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:8px; background-color:#E8707B; font-size:1px; mso-line-height-rule:exactly; line-height:8px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:17px; background-color:#F28792; font-size:1px; mso-line-height-rule:exactly; line-height:17px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:10px; background-color:#E8707B; font-size:1px; mso-line-height-rule:exactly; line-height:10px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:5px; background-color:#E8707B; font-size:1px; mso-line-height-rule:exactly; line-height:5px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:3px; background-color:#B95D6B; font-size:1px; mso-line-height-rule:exactly; line-height:3px;">&nbsp;</div></td>
                        <td valign="middle" align="center" style="font-size:0; line-height:0;"><div style="width:2px; height:2px; background-color:#98505D; font-size:1px; mso-line-height-rule:exactly; line-height:2px;">&nbsp;</div></td>
                      </tr>
                    </table>
                    <!--[if mso]></td></tr></table><![endif]-->
                    <!--{{/if}}-->
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="border-collapse:separate; border-spacing:0; mso-table-lspace:0pt; mso-table-rspace:0pt; width:100%; table-layout:fixed;">
                <tr>
                  <td align="left" style="padding:31px 0 10px;">
                    <table role="presentation" border="0" cellspacing="0" cellpadding="0" style="border-collapse:separate; border-spacing:0; mso-table-lspace:0pt; mso-table-rspace:0pt; max-width:100%;">
                      <tr>
                        <td align="left" bgcolor="{{#if urgent}}#FFF9F8{{else}}#1C1217{{/if}}"
                            style="border-radius:5px; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:11px; line-height:16px; font-weight:700; text-transform:uppercase; letter-spacing:1.65px; overflow-wrap:anywhere; word-wrap:break-word; word-break:break-word;
                                   background-color:#1C1217; color:#F68C97; padding:0;
                                   {{#if urgent}} background-color:#FFF9F8;{{/if}}{{#if urgent}} color:#991534;{{/if}}{{#if urgent}} padding:4px 9px;{{/if}}">{{subject_context}}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td align="left" style="padding:0; overflow-wrap:anywhere; word-wrap:break-word; word-break:break-word;">
                    <h1 style="margin:0; font-family:'Space Grotesk', 'Helvetica Neue', Helvetica, Arial, sans-serif; color:#FFF9F8; font-size:25px; font-weight:600; line-height:33px; letter-spacing:-0.55px; text-wrap:balance; overflow-wrap:anywhere; word-wrap:break-word; word-break:break-word;">{{intro}}</h1>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Shared message -->
          <tr>
            <td align="left" bgcolor="#FFFEFD" style="padding:16px 6.45% 36px; mso-padding-alt:16px 40px 36px 40px; background-color:#FFFEFD; border:1px solid #EADFE1; border-top:0; border-radius:0 0 18px 18px;">
              <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="border-collapse:separate; border-spacing:0; mso-table-lspace:0pt; mso-table-rspace:0pt; width:100%; table-layout:fixed;">
                <tr>
                  <td style="padding:0;">
                    <table aria-label="HR territory update details" width="100%" border="0" cellspacing="0" cellpadding="0" style="border-collapse:separate; border-spacing:0; mso-table-lspace:0pt; mso-table-rspace:0pt; width:100%; table-layout:fixed;">
                      <tr>
                        <th scope="row" width="36%" align="left" valign="middle" style="width:36%; padding:13px 8px 13px 0; border-bottom:1px solid #F0E4E5; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:14px; font-weight:400; line-height:22px; color:#6F6368; text-align:left;">Territory</th>
                        <td align="right" valign="middle" style="padding:13px 0; border-bottom:1px solid #F0E4E5; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:15px; font-weight:600; line-height:22px; color:#1C1217; text-align:right; overflow-wrap:anywhere; word-wrap:break-word; word-break:break-word;">{{territory}}</td>
                      </tr>
                      <tr>
                        <th scope="row" width="36%" align="left" valign="middle" style="width:36%; padding:13px 8px 13px 0; border-bottom:1px solid #F0E4E5; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:14px; font-weight:400; line-height:22px; color:#6F6368; text-align:left;">Type</th>
                        <td align="right" valign="middle" style="padding:13px 0; border-bottom:1px solid #F0E4E5; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:15px; font-weight:600; line-height:22px; color:#1C1217; text-align:right; overflow-wrap:anywhere; word-wrap:break-word; word-break:break-word;">{{type}}</td>
                      </tr>
                      <tr>
                        <th scope="row" width="36%" align="left" valign="middle" style="width:36%; padding:13px 8px 13px 0; border-bottom:1px solid #F0E4E5; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:14px; font-weight:400; line-height:22px; color:#6F6368; text-align:left;">Month</th>
                        <td align="right" valign="middle" style="padding:13px 0; border-bottom:1px solid #F0E4E5; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:15px; font-weight:600; line-height:22px; color:#1C1217; text-align:right; overflow-wrap:anywhere; word-wrap:break-word; word-break:break-word;">{{month}}</td>
                      </tr>
                      <tr>
                        <th scope="row" width="36%" align="left" valign="middle" style="width:36%; padding:13px 8px 13px 0; border-bottom:1px solid #F0E4E5; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:14px; font-weight:400; line-height:22px; color:#6F6368; text-align:left;">Submitted by</th>
                        <td align="right" valign="middle" style="padding:13px 0; border-bottom:1px solid #F0E4E5; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:15px; font-weight:600; line-height:22px; color:#1C1217; text-align:right; overflow-wrap:anywhere; word-wrap:break-word; word-break:break-word;">{{submitted_by}}</td>
                      </tr>
                      <tr>
                        <th scope="row" width="36%" align="left" valign="middle" style="width:36%; padding:13px 8px 0 0; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:14px; font-weight:400; line-height:22px; color:#6F6368; text-align:left;">Status</th>
                        <td align="right" valign="middle" style="padding:13px 0 0; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:15px; font-weight:600; line-height:22px; color:#1C1217; text-align:right; overflow-wrap:anywhere; word-wrap:break-word; word-break:break-word;">
                          <span style="display:inline-block; max-width:100%; box-sizing:border-box; border-radius:20px; padding:3px 11px; background-color:#FBEDEF; color:#853447; font-size:13px; line-height:20px; font-weight:600; text-align:left; overflow-wrap:anywhere; word-wrap:break-word; word-break:break-word;"><span aria-hidden="true" style="color:#BF4357; font-size:14px;">&bull;&nbsp;</span>{{status}}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!--{{#if quote_text}}-->
                <tr>
                  <td style="padding:26px 0 0;">
                    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="border-collapse:separate; border-spacing:0; mso-table-lspace:0pt; mso-table-rspace:0pt; width:100%; table-layout:fixed;">
                      <tr>
                        <td align="left" bgcolor="#FDF5F5" style="padding:17px 20px 18px; background-color:#FDF5F5; border-radius:0 9px 9px 0; overflow-wrap:anywhere; word-wrap:break-word; word-break:break-word; border-left:3px solid #E8707B;{{#if urgent}} border-left-color:#AA1B3C;{{/if}}">
                          <!--{{#if quote_label}}-->
                          <p style="margin:0 0 6px; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:11px; line-height:16px; font-weight:700; text-transform:uppercase; letter-spacing:1.35px; color:#943448; overflow-wrap:anywhere; word-wrap:break-word; word-break:break-word;">{{quote_label}}</p>
                          <!--{{/if}}-->
                          <p style="margin:0; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:15px; line-height:23px; color:#412E36; white-space:pre-line; overflow-wrap:anywhere; word-wrap:break-word; word-break:break-word;">{{quote_text}}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!--{{/if}}-->
                <!-- Dashboard action -->
                <tr>
                  <td align="left" style="padding:26px 0 0;">
                    <table role="presentation" align="left" border="0" cellspacing="0" cellpadding="0" style="border-collapse:separate; border-spacing:0; mso-table-lspace:0pt; mso-table-rspace:0pt; max-width:100%;">
                      <tr>
                        <td align="center" bgcolor="{{#if urgent}}#AA1B3C{{else}}#1C1217{{/if}}" style="border-radius:9px; mso-padding-alt:12px 17px; background-color:#1C1217; border:1px solid #77505E; {{#if urgent}} background-color:#AA1B3C;{{/if}}{{#if urgent}} border-color:#AA1B3C;{{/if}}">
                          <a href="{{cta_url}}" target="_blank"
                             style="display:block; padding:12px 17px; border-radius:8px; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:15px; line-height:22px; font-weight:700; letter-spacing:-0.25px; text-decoration:none; text-align:center; mso-padding-alt:0;
                                    overflow-wrap:anywhere; word-wrap:break-word; word-break:break-word; color:#FFF9F8; background-color:#1C1217;{{#if urgent}} background-color:#AA1B3C;{{/if}}"
                            >{{cta_label}}<span aria-hidden="true" style="font-family:Arial, sans-serif; font-size:21px; line-height:20px; font-weight:400; color:#E8707B;{{#if urgent}} color:#FFF9F8;{{/if}}">&nbsp;&nbsp;&#8594;</span></a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Delivery notice -->
          <tr>
            <td align="center" style="padding:20px 2% 0; text-align:center; font-family:Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size:12px; line-height:19px; letter-spacing:-0.1px; color:#6F6368;">
              <span style="display:inline-block;">Sent automatically by <strong style="font-weight:600;">HrCadence</strong> ·</span>
              <span style="display:inline-block;">Full Steam Staffing ·</span>
              <span style="display:inline-block;">do not reply — respond in the dashboard.</span>
            </td>
          </tr>
        </table>
        <!--[if mso]>
        </td></tr></table>
        <![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>
`;
