const jsPsych = initJsPsych({ display_element: "experiment" });

const hello = {
  type: jsPsychHtmlKeyboardResponse,
  stimulus: "<p>Hello. Press any key.</p>",
};

jsPsych.run([hello]);
