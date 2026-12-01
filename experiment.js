const PALETTE = {
  red:    { hex: "#e8312f", key: "d" },
  green:  { hex: "#2fb84a", key: "f" },
  blue:   { hex: "#3d7bf0", key: "j" },
  yellow: { hex: "#f2d21b", key: "k" },
};

const COLOURS = Object.keys(PALETTE);
// ["red", "green", "blue", "yellow"]

const KEY_FOR_COLOUR = Object.fromEntries(COLOURS.map((c) => [c, PALETTE[c].key]));
// { red: "d", green: "f", ... }

const VALID_KEYS = Object.values(KEY_FOR_COLOUR);

const jsPsych = initJsPsych({ display_element: "experiment" });

const hello = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: "<p>Hello. Press any key.</p>",
};

jsPsych.run([hello]);
