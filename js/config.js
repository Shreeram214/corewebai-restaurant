/*
 * Site settings – the ONLY place to paste your Apps Script web app URL.
 *
 * After deploying apps-script/Code.gs as a Web app (see README.md),
 * paste the URL that ends in /exec between the quotes, for example:
 *   SCRIPT_URL: "https://script.google.com/macros/s/AKfy.../exec",
 *
 * Leave it empty and the menu page shows the built-in backup menu
 * (js/menu-data.js); the admin page shows a setup message.
 */
window.SITE_CONFIG = {
  SCRIPT_URL: "",

  // Contact details used by the WhatsApp booking form (demo values).
  WHATSAPP_NUMBER: "919876543210",
  PHONE: "+919876543210",
  MAPS_DIRECTIONS: "https://www.google.com/maps/dir/?api=1&destination=Sangli%2C+Maharashtra",

  // Opening hours in India time (24h clock). Used for "Open now / Closed now".
  OPEN_HOUR: 11,
  CLOSE_HOUR: 23
};
