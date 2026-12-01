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

const CSV_COLUMNS = ["trial_number", "word", "ink_colour", "condition",
                     "key_pressed", "correct", "rt_ms"];

const jsPsych = initJsPsych({ display_element: "experiment" });

const hello = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: "<p>Hello. Press any key.</p>",
};

function showKeyMapping() {
  document.getElementById("key-mapping").innerHTML = COLOURS.map(
    (c) => `<span class="mapping-item"><kbd>${KEY_FOR_COLOUR[c].toUpperCase()}</kbd>
            ${swatch(c)}${c}</span>`
  ).join("");
}

function swatch(colour) {
  return `<span class="swatch" style="background: ${PALETTE[colour].hex}"></span>`;
}

const instructions = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: `
    <div class="instructions">
      <h1>Colour-naming task</h1>
      <p>Report the <b>ink colour</b> of the word and <b>ignore what the word says</b>.</p>
      <table class="mapping-table">
        ${COLOURS.map((c) => `<tr><td><kbd>${KEY_FOR_COLOUR[c].toUpperCase()}</kbd></td>
                               <td>${swatch(c)}${c}</td></tr>`).join("")}
      </table>
      <p class="prompt">Press <kbd>SPACE</kbd> to begin.</p>
    </div>`,
  choices: [" "],               // the space bar is written " "
};

function stroopWord(word, ink) {
  return `<div class="stroop-word" style="color: ${PALETTE[ink].hex}">${word.toUpperCase()}</div>`;
}

const testTrial = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: stroopWord("red", "blue"),
  choices: VALID_KEYS,          // only these keys count; others are ignored
  response_ends_trial: true,    // the first valid key ends the trial
};

const CONGRUENT_REPEATS = 6;
const INCONGRUENT_REPEATS = 2;

function buildTrialList() {
  const trials = [];
  for (const word of COLOURS) {
    for (const ink of COLOURS) {
      const congruent = word === ink;
      const repeats = congruent ? CONGRUENT_REPEATS : INCONGRUENT_REPEATS;
      for (let i = 0; i < repeats; i++) {
        trials.push({
          word, ink,      // shorthand for word: word, ink: ink
          condition: congruent ? "congruent" : "incongruent",
          correct_key: KEY_FOR_COLOUR[ink],
        });
      }
    }
  }
  return trials;
}

let trialCounter = 0;

const stroopTrial = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: () => stroopWord(
    jsPsych.evaluateTimelineVariable("word"),
    jsPsych.evaluateTimelineVariable("ink")),
  choices: VALID_KEYS,
  response_ends_trial: true,

  data: {
    task: "stroop",
    word: jsPsych.timelineVariable("word"),
    ink_colour: jsPsych.timelineVariable("ink"),
    condition: jsPsych.timelineVariable("condition"),
    correct_key: jsPsych.timelineVariable("correct_key"),
  },

  on_finish: (data) => {
    trialCounter += 1;
    data.trial_number = trialCounter;
    data.key_pressed = data.response;
    data.correct = data.response === data.correct_key ? 1 : 0;
    data.rt_ms = Math.round(data.rt);
  },
};

const fixation = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: '<div class="fixation">+</div>',
  choices: "NO_KEYS",       // no key can end it
  trial_duration: 500,      // it ends itself after 500 ms
};

const trialProcedure = {
  timeline: [fixation, stroopTrial],              // what to run for each row
  timeline_variables: buildTrialList(), // the rows
  randomize_order: true,                // shuffle the rows
};

function resultsAsCsv() {
  const rows = jsPsych.data.get().filter({ task: "stroop" }).values();
  const lines = [CSV_COLUMNS.join(",")];                  // header line
  for (const row of rows) {
    lines.push(CSV_COLUMNS.map((c) => row[c]).join(","));  // one line per trial
  }
  return lines.join("\n") + "\n";
}

function localTimestamp() {
  const d = new Date(), pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
}

function downloadCsv() {
  const blob = new Blob([resultsAsCsv()], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `stroop_results_${localTimestamp()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const end = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: () => `
    <div class="end-screen">
      <p>All trials are done. Thank you!</p>
      <p>${jsPsych.data.get().filter({ task: "stroop" }).count()} trials were recorded.</p>
      <button id="download-csv" class="download-button">Download results (CSV)</button>
    </div>`,
  choices: "NO_KEYS",
  on_load: () => document.getElementById("download-csv")
                         .addEventListener("click", downloadCsv),
};

showKeyMapping()
jsPsych.run([instructions, trialProcedure, end]);
