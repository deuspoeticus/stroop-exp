// Stroop task built with jsPsych 8.
// A colour word appears; the participant presses the key for its INK colour.
// 48 trials (24 congruent, 24 incongruent) in random order, CSV download at the end.

// ---------- Settings ----------

// Every colour fact lives here: how it looks on screen and its response key.
// D/F for the left hand, J/K for the right hand.
const PALETTE = {
  red:    { hex: "#e8312f", key: "d" },
  green:  { hex: "#2fb84a", key: "f" },
  blue:   { hex: "#3d7bf0", key: "j" },
  yellow: { hex: "#f2d21b", key: "k" },
};

// Everything else is derived from the palette
const COLOURS = Object.keys(PALETTE);
// ["red", "green", "blue", "yellow"]

const KEY_FOR_COLOUR = Object.fromEntries(COLOURS.map((c) => [c, PALETTE[c].key]));
// { red: "d", green: "f", ... }

const VALID_KEYS = Object.values(KEY_FOR_COLOUR);
// ["d", "f", "j", "k"]

// 4 congruent pairs x 6 + 12 incongruent pairs x 2 = 24 + 24 = 48 trials
const CONGRUENT_REPEATS = 6;
const INCONGRUENT_REPEATS = 2;

const FIXATION_MS = 500;

// Columns of the results file, in order
const CSV_COLUMNS = ["trial_number", "word", "ink_colour", "condition",
                     "key_pressed", "correct", "rt_ms"];

// ---------- jsPsych ----------

const jsPsych = initJsPsych({ display_element: "experiment" });

// ---------- Helpers ----------

// A colour word drawn in a given ink colour
function stroopWord(word, ink) {
  return `<div class="stroop-word" style="color: ${PALETTE[ink].hex}">${word.toUpperCase()}</div>`;
}

// A small coloured square for the key mapping
function swatch(colour) {
  return `<span class="swatch" style="background: ${PALETTE[colour].hex}"></span>`;
}

// Fill the always-visible footer with the key mapping
function showKeyMapping() {
  document.getElementById("key-mapping").innerHTML = COLOURS.map(
    (c) => `<span class="mapping-item"><kbd>${KEY_FOR_COLOUR[c].toUpperCase()}</kbd>
            ${swatch(c)}${c}</span>`
  ).join("");
}

// Every word/ink combination, tagged with its condition and correct key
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
          correct_key: KEY_FOR_COLOUR[ink],   // key for the INK, not the word
        });
      }
    }
  }
  return trials;
}

// Turn the recorded Stroop trials into CSV text, one row per trial
function resultsAsCsv() {
  const rows = jsPsych.data.get().filter({ task: "stroop" }).values();
  const lines = [CSV_COLUMNS.join(",")];                  // header line
  for (const row of rows) {
    lines.push(CSV_COLUMNS.map((c) => row[c]).join(","));  // one line per trial
  }
  return lines.join("\n") + "\n";
}

// Local date and time as YYYYMMDD_HHMM, for the file name
function localTimestamp() {
  const d = new Date(), pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
}

// Offer the CSV text to the browser as a file download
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

// ---------- Screens ----------

const instructions = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: `
    <div class="instructions">
      <h1>Colour-naming task</h1>
      <p>A colour word will appear in the middle of the screen, one at a time.</p>
      <p>Report the <b>ink colour</b> of the word and <b>ignore what the word says</b>.</p>
      <p>Respond with these keys:</p>
      <table class="mapping-table">
        ${COLOURS.map((c) => `<tr><td><kbd>${KEY_FOR_COLOUR[c].toUpperCase()}</kbd></td>
                               <td>${swatch(c)}${c}</td></tr>`).join("")}
      </table>
      <p>The mapping stays visible at the bottom of the screen.</p>
      <p>Respond as quickly and accurately as you can.</p>
      <p class="prompt">Press <kbd>SPACE</kbd> to begin.</p>
    </div>`,
  choices: [" "],               // the space bar is written " "
};

// A short pause with a cross before each word
const fixation = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: '<div class="fixation">+</div>',
  choices: "NO_KEYS",           // no key can end it
  trial_duration: FIXATION_MS,  // it ends itself
};

let trialCounter = 0;

// One Stroop word; values come from the current row of the trial list
const stroopTrial = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: () => stroopWord(
    jsPsych.evaluateTimelineVariable("word"),
    jsPsych.evaluateTimelineVariable("ink")),
  choices: VALID_KEYS,          // only these keys count; others are ignored
  response_ends_trial: true,    // the first valid key ends the trial

  // Labels saved with this trial's data
  data: {
    task: "stroop",
    word: jsPsych.timelineVariable("word"),
    ink_colour: jsPsych.timelineVariable("ink"),
    condition: jsPsych.timelineVariable("condition"),
    correct_key: jsPsych.timelineVariable("correct_key"),
  },

  // Runs right after the key press; rt is measured from when the word appeared
  on_finish: (data) => {
    trialCounter += 1;
    data.trial_number = trialCounter;
    data.key_pressed = data.response;
    data.correct = data.response === data.correct_key ? 1 : 0;
    data.rt_ms = Math.round(data.rt);
  },
};

// Fixation + word for every row of the trial list, rows in random order
const trialProcedure = {
  timeline: [fixation, stroopTrial],    // what to run for each row
  timeline_variables: buildTrialList(), // the rows
  randomize_order: true,                // shuffle the rows
};

// Final screen: stays up and offers the CSV download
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

// ---------- Run ----------

showKeyMapping();
jsPsych.run([instructions, trialProcedure, end]);
