/* =========================================================
   EDIT EVERYTHING HERE — prices, names, contact, loyalty rules
   ========================================================= */
window.CONFIG = {
  partner: {
    name: "Sebahi",
    title: "Your digital partner",
    whatsapp: "", // e.g. "9613123456" (no + or spaces). Leave empty to hide the WhatsApp button.
    email: "",    // e.g. "hello@sebahi.services"
    portfolio: ["Restaurant & diner websites", "Loyalty & rewards systems", "QR staff attendance apps", "Admin dashboards"]
  },
  business: {
    name: "Caffeine 1992",
    tagline: "Coffee worth coming back for",
    city: "Lebanon"
  },
  loyalty: {
    pointsPerDollar: 10,        // $1 spent = 10 points
    rewards: [
      { pts: 100, name: "Free espresso" },
      { pts: 200, name: "Free latte" },
      { pts: 350, name: "Free 250g bag of beans" }
    ]
  },
  pricing: {
    currency: "$",
    // OPTION A — Digital partner (monthly retainer)
    retainerMonthly: 249,
    retainerMinMonths: 12,
    retainerSetup: 0,             // setup fee on Option A (build is included)
    retainerSetupWaivedValue: 1500, // shown crossed-out as "normally"
    // OPTION B — One-time build, handed over
    oneTimePrice: 1500,
    oneTimeSupportDays: 30,
    // Rough monthly costs the owner carries alone on Option B (shown for comparison)
    oneTimeOwnerMonthlyEstimate: "150–300",
    // Optional add-ons for Option B owners who later want them
    addonHourly: 25
  },
  timeline: {
    loyaltyLiveWeeks: 2,
    websiteLiveWeeks: 3,
    attendanceWeeks: 4,
    shippingStoreWeeks: 8
  },
  proposalValidDays: 14
};
