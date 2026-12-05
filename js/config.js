// ============================================================
//  DevInventor – site settings. EDIT THESE VALUES BEFORE GOING LIVE.
// ============================================================
const DEVINVENTOR_CONFIG = {
  siteName: "DevInventor",

  // Dev Inventor learning platform (the learn/ app) once it is online, e.g. "https://devinventor-learn.onrender.com/".
  // Leave empty to hide the "Learn" link on the home page.
  learnUrl: "",

  // WhatsApp number that receives project requests.
  // Country code + number, digits only (no +, spaces or dashes). Example for India: 919876543210
  whatsappNumber: "919618428273",

  // PhonePe number shown to customers for payment
  phonepeNumber: "9618705747",

  // ---- Automatic WhatsApp alerts to YOU (on every login, sign-up and project request) ----
  // Free service: https://www.callmebot.com/blog/free-api-whatsapp-messages/
  // 1) Save +34 644 66 32 62 in your phone contacts (any name, e.g. "CallMeBot")
  // 2) From WhatsApp 9618428273 send this message to it:  I allow callmebot to send me messages
  // 3) It replies with your API key – paste it below.
  callmebotApiKey: "",

  contactEmail: "2465devendra@gmail.com",
  instagram: "devinventor2010",
  contactPhone: "+91 96184 28273",
  location: "India",

  // Private coupon codes, stored only as SHA-256 hashes so the code is not visible.
  // Key = sha256 of the code in CAPITALS with spaces removed; value = discount in INR.
  // Ask Claude to add/change a coupon, or run:  printf 'MYCODE' | sha256sum
  coupons: { "96d71e6d2ffc149f7702139e9c0f86bd7d972a5c822fc33a4ffd0e0639df1090": 500 },
};
