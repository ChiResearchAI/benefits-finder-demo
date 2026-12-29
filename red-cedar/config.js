/* Everything a Nation can change without a developer lives here: names, programs, rules, wording, test households.
   All households are invented. Rules marked basis:"published" were read from the linked public page.
   Rules marked basis:"assumption" are ours and need Human Services to confirm them. */
(function (root) {
  "use strict";
  const person = (role, age, tribe) => ({ role, age, tribe });
  const home = (id, name, note, profile, expected) => ({ id, name, note, profile, expected });

  const cedar = {
    id: "demo-b",
    name: "Red Cedar Nation (fictional)",
    citizenLabel: "Red Cedar citizen",
    placeQuestion: "Where do you live?",
    contact: { name: "Family Services", phone: "555-0142" },
    notice: "Red Cedar Nation is fictional. Every household and program here is invented.",
    limits: ["Red Cedar Nation, its programs and its rules are invented. They show a second Nation running the same software."],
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

  const otherCopy = ["Back to the main demonstration", "../#about"];
  const data = { deployments: [cedar], strings, otherCopy };
  if (typeof module !== "undefined" && module.exports) module.exports = data;
  else root.CONFIG = data;
})(typeof window !== "undefined" ? window : globalThis);
