/* Everything a Nation can change without a developer lives here: names, programs, rules, wording, test households.
   All households are invented. Rules marked basis:"published" were read from the linked public page.
   Rules marked basis:"assumption" are ours and need Human Services to confirm them. */
(function (root) {
  "use strict";
  const BASE = "https://www.cherokee.gov/departments/human-services/family-assistance/";
  const GA = BASE + "general-assistance-program/", TEA = BASE + "tribal-emergency-assistance-program/",
    FOOD = BASE + "food-distribution-program/",
    PLAN = "https://liheapch.ncat.org/docs/2025/tribal_plans/OK_CherokeeNation_2025.pdf",
    FNS = "https://www.fna.usda.gov/fdpir/net-monthly-income-standards";
  const person = (role, age, tribe) => ({ role, age, tribe });
  const home = (id, name, note, profile, expected) => ({ id, name, note, profile, expected });

  const cherokee = {
    id: "demo-a",
    name: "Rules read from Cherokee Nation public pages",
    citizenLabel: "Cherokee Nation citizen",
    placeQuestion: "Where do you live?",
    contact: { name: "Human Services", phone: "918-453-5422" },
    places: [
      ["reservation", "Inside the Cherokee Nation reservation"],
      ["excluded", "Inside the reservation, in Tulsa County south of 56th Street North"],
      ["outside", "Outside the reservation"],
    ],
    programs: [
      {
        id: "ga", name: "General Assistance", summary: "Help with essential living needs.",
        url: GA, readOn: "Dec 28, 2026", next: "Ask Human Services about General Assistance.",
        conditions: [
          { id: "ga1", field: "anyTribalCitizen", op: "yes", basis: "published", source: GA,
            met: "Someone in your home is a citizen of a federally recognized tribe.",
            unmet: "This program is for citizens of federally recognized tribes.",
            ask: "Tell us if anyone in your home is a tribal citizen." },
          { id: "ga2", field: "residence", op: "oneOf", value: ["reservation", "excluded"], basis: "published", source: GA,
            met: "You live inside the reservation.", unmet: "This program is for people who live inside the reservation.",
            ask: "Tell us where you live." },
          { id: "ga3", field: "months", op: "atLeast", value: 6, basis: "published", source: GA,
            met: "You have lived here for at least {value} months.",
            unmet: "You need to live here for {value} months first. You have told us {months}.",
            ask: "Tell us how long you have lived here." },
          { id: "ga4", field: "shortOnBasics", op: "yes", basis: "published", source: GA,
            met: "You do not have enough for essential living needs right now.",
            unmet: "This program is for people who cannot cover essential living needs.",
            ask: "Tell us if you can cover food, housing and other basics." },
          { id: "ga5", field: "otherTribeAid", op: "no", basis: "published", source: GA,
            met: "You do not get General Assistance from another tribe.",
            unmet: "You cannot get General Assistance from two tribes at once.",
            ask: "Tell us if another tribe already gives you General Assistance." },
        ],
        staffCheck: ["Other rules may apply, depending on your family."],
      },
      {
        id: "tea", name: "Tribal Emergency Assistance", summary: "Short-term help in an emergency.",
        url: TEA, readOn: "Dec 28, 2026", next: "Call Human Services today if the need is urgent.",
        conditions: [
          { id: "tea1", field: "anyNationCitizen", op: "yes", basis: "published", source: TEA,
            met: "Someone in your home is a Cherokee Nation citizen.",
            unmet: "At least one person in the home must be a Cherokee Nation citizen.",
            ask: "Tell us if anyone in your home is a Cherokee Nation citizen." },
          { id: "tea2", field: "residence", op: "oneOf", value: ["reservation", "excluded"], basis: "published", source: TEA,
            met: "You live inside the reservation.", unmet: "This program is for people who live inside the reservation.",
            ask: "Tell us where you live." },
          { id: "tea3", field: "urgentNeed", op: "yes", basis: "assumption", source: "",
            met: "You told us about an urgent need.", unmet: "You have not told us about an urgent need.",
            ask: "Tell us about shut-off notices and basic needs." },
        ],
        staffCheck: ["Staff will check your income. The limit is not published online.",
          "Staff will check if another program should help first."],
      },
      {
        id: "liheap", name: "Energy Assistance (LIHEAP)", summary: "Help with heating, cooling or a shut-off notice.",
        url: BASE + "low-income-home-energy-assistance-program/", readOn: "Dec 28, 2026",
        next: "Ask Human Services which energy help is open now. Dates change each year.",
        priority: "Homes with someone 60 or older, or with a disability, get priority.",
        conditions: [
          { id: "li1", field: "headNativeDescent", op: "yes", basis: "published", source: PLAN,
            met: "The head of your home, or their spouse, is of Native descent.",
            unmet: "The head of the home, or their spouse, must be of Native descent.",
            ask: "Tell us about the head of your home and their spouse." },
          { id: "li2", field: "residence", op: "oneOf", value: ["reservation", "excluded"], basis: "published", source: PLAN,
            met: "You live inside the reservation.", unmet: "This program is for people who live inside the reservation.",
            ask: "Tell us where you live." },
          { id: "li3", field: "income", op: "atMostBySize", basis: "published", source: PLAN,
            value: { sizes: [1995, 2705, 3415, 4125, 4835, 5545, 6255, 6965], extra: 710 },
            met: "Your income is at or below ${limit} a month for a home of {size}.",
            unmet: "Your income is above ${limit} a month, the limit for a home of {size}.",
            ask: "Tell us your monthly income." },
        ],
        staffCheck: [],
      },
      {
        id: "food", name: "Food Distribution Program", summary: "Groceries from a Food Distribution store.",
        url: FOOD, readOn: "Dec 18, 2026", next: "Bring proof of citizenship, address, income and identity.",
        conditions: [
          { id: "fo1", field: "anyTribalCitizen", op: "yes", basis: "published", source: FOOD,
            met: "Someone in your home is a citizen of a federally recognized tribe.",
            unmet: "This program asks for citizenship in a federally recognized tribe.",
            ask: "Tell us if anyone in your home is a tribal citizen." },
          { id: "fo2", field: "residence", op: "oneOf", value: ["reservation"], basis: "published", source: FOOD,
            met: "You live in the area this program serves.",
            unmet: "This program does not serve your address.",
            ask: "Tell us where you live." },
          { id: "fo3", field: "income", op: "atMostBySize", basis: "published", source: FNS, onUnmet: "ask",
            value: { sizes: [1547, 2021, 2494, 2979, 3492, 4005, 4478, 4952], extra: 474 },
            met: "Your income is at or below ${limit} a month for a home of {size}.",
            unmet: "Your income is above ${limit} a month, but staff subtract some costs first. Ask them to check.",
            ask: "Tell us your monthly income." },
        ],
        staffCheck: [],
      },
    ],
    tests: [
      home("t1", "Family of three, moved here three months ago", "Has a shut-off notice",
        { residence: "reservation", months: 3, income: 2900, shutoff: "yes", basics: "yes", otherAid: "no", disabled: "no",
          members: [person("head", 34, "nation"), person("spouse", 33, "none"), person("child", 6, "nation")] },
        { ga: "no", tea: "fit", liheap: "fit", food: "ask" }),
      home("t2", "Elder living alone", "Fixed income, long-time resident",
        { residence: "reservation", months: 240, income: 1310, shutoff: "no", basics: "no", otherAid: "no", disabled: "no",
          members: [person("head", 72, "nation")] },
        { ga: "no", tea: "no", liheap: "fit", food: "fit" }),
      home("t3", "Family of four in south Tulsa County", "Citizens of another tribe",
        { residence: "excluded", months: 30, income: 2600, shutoff: "no", basics: "yes", otherAid: "no", disabled: "no",
          members: [person("head", 41, "other"), person("spouse", 39, "none"), person("child", 12, "other"), person("child", 9, "other")] },
        { ga: "fit", tea: "no", liheap: "fit", food: "no" }),
      home("t4", "Some answers left blank", "Income and time here unknown",
        { residence: "reservation", months: "", income: "", shutoff: "", basics: "yes", otherAid: "", disabled: "",
          members: [person("head", 28, "nation"), person("child", 2, "")] },
        { ga: "ask", tea: "fit", liheap: "ask", food: "ask" }),
      home("t5", "Citizen living in another state", "Outside the reservation",
        { residence: "outside", months: 0, income: 1500, shutoff: "no", basics: "yes", otherAid: "no", disabled: "no",
          members: [person("head", 50, "nation")] },
        { ga: "no", tea: "no", liheap: "no", food: "no" }),
      home("t6", "Income exactly at the energy limit", "Checks the boundary",
        { residence: "reservation", months: 12, income: 2705, shutoff: "no", basics: "no", otherAid: "no", disabled: "no",
          members: [person("head", 45, "nation"), person("spouse", 44, "nation")] },
        { ga: "no", tea: "no", liheap: "fit", food: "ask" }),
      home("t7", "Child is the only citizen", "Parent has no Native descent",
        { residence: "reservation", months: 18, income: 1700, shutoff: "yes", basics: "yes", otherAid: "no", disabled: "no",
          members: [person("head", 30, "none"), person("child", 4, "nation")] },
        { ga: "fit", tea: "fit", liheap: "no", food: "fit" }),
      home("t8", "Home of ten people", "Checks limits past eight people",
        { residence: "reservation", months: 6, income: 8385, shutoff: "no", basics: "yes", otherAid: "yes", disabled: "yes",
          members: [person("head", 40, "nation"), person("spouse", 40, "nation")].concat(
            Array.from({ length: 8 }, (_, i) => person("child", 2 + i, "nation"))) },
        { ga: "no", tea: "fit", liheap: "fit", food: "ask" }),
    ],
  };

  const cedar = {
    id: "demo-b",
    name: "Red Cedar Nation (fictional)",
    citizenLabel: "Red Cedar citizen",
    placeQuestion: "Where do you live?",
    contact: { name: "Family Services", phone: "555-0142" },
    places: [["reservation", "In a Red Cedar district"], ["outside", "Somewhere else"]],
    programs: [
      {
        id: "fuel", name: "Winter Fuel Help", summary: "One delivery of propane or firewood each winter.", url: "", readOn: "",
        next: "Call Family Services before December 1.", staffCheck: [],
        conditions: [
          { id: "fu1", field: "anyNationCitizen", op: "yes", basis: "assumption", source: "",
            met: "Someone in your home is a Red Cedar citizen.", unmet: "Someone in your home must be a Red Cedar citizen.",
            ask: "Tell us if anyone in your home is a Red Cedar citizen." },
          { id: "fu2", field: "priority", op: "yes", basis: "assumption", source: "",
            met: "Someone in your home is 60 or older, or has a disability.",
            unmet: "This program is for homes with an elder or a person with a disability.",
            ask: "Tell us if anyone in your home has a disability." },
        ],
      },
      {
        id: "pantry", name: "Community Pantry", summary: "A weekly food box.", url: "", readOn: "",
        next: "Visit the pantry on Thursday.", staffCheck: [],
        conditions: [
          { id: "pa1", field: "residence", op: "oneOf", value: ["reservation"], basis: "assumption", source: "",
            met: "You live in a Red Cedar district.", unmet: "The pantry serves Red Cedar districts only.", ask: "Tell us where you live." },
          { id: "pa2", field: "income", op: "atMost", value: 3200, basis: "assumption", source: "",
            met: "Your income is at or below ${value} a month.", unmet: "Your income is above ${value} a month.",
            ask: "Tell us your monthly income." },
        ],
      },
    ],
    tests: [
      home("c1", "Elder living alone", "Red Cedar citizen",
        { residence: "reservation", months: 100, income: 1400, shutoff: "no", basics: "no", otherAid: "no", disabled: "no",
          members: [person("head", 70, "nation")] }, { fuel: "fit", pantry: "fit" }),
      home("c2", "Young couple, higher income", "One Red Cedar citizen",
        { residence: "reservation", months: 10, income: 5200, shutoff: "no", basics: "no", otherAid: "no", disabled: "no",
          members: [person("head", 29, "nation"), person("spouse", 30, "none")] }, { fuel: "no", pantry: "no" }),
    ],
  };

  // Every word a citizen sees on the finder page. "{...}" is filled in by the page.
  const strings = {
    title: "Find help for your household",
    intro: "Answer once. See which programs may fit, and why. Staff make the final decision.",
    people: "Who lives in your home?", addPerson: "Add a person", remove: "Remove",
    age: "Age", role: "Who is this?", tribe: "Tribal citizenship",
    head: "Head of home", spouse: "Spouse or partner", child: "Child", adult: "Other adult",
    tOther: "Citizen of another federally recognized tribe", tAncestry: "Native descent, not a citizen", tNone: "Neither",
    notSure: "Not sure yet", yes: "Yes", no: "No",
    months: "How many months have you lived there?", monthsHint: "For 2 years, enter 24.",
    income: "Monthly income for the whole home, before taxes", incomeHint: "A close guess is fine. Leave it blank if you are not sure.",
    shutoff: "Do you have a utility shut-off notice?", basics: "Are you short of money for food, housing or other basics?",
    otherAid: "Does another tribe give you General Assistance now?", disabled: "Does anyone in your home have a disability?",
    results: "Your results", fit: "May fit", ask: "We need one more answer", check: "Ask staff to check", nope: "Probably not right now",
    why: "Why", staffCheck: "What staff will check", next: "Next step", call: "Call {name} at {phone}",
    source: "Read the program page", summary: "Make a one-page summary", close: "Close summary", print: "Print",
  };

  const data = { deployments: [cherokee, cedar], strings };
  if (typeof module !== "undefined" && module.exports) module.exports = data;
  else root.CONFIG = data;
})(typeof window !== "undefined" ? window : globalThis);
