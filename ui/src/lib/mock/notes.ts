/** Sample session notes for the note-review screen (fictional). */
export type Verdict = "supports" | "partial" | "does_not_support";

export interface NoteSample {
  id: string;
  label: string;
  text: string;
  context: { cpt: string; billedMinutes: number; goals: string; role: string };
  result: {
    verdict: Verdict;
    confidence: number;
    reasons: string[];
    spans: Array<[number, number]>;
  };
}

function spanOf(text: string, phrase: string): [number, number] {
  const start = text.indexOf(phrase);
  return start < 0 ? [0, 0] : [start, start + phrase.length];
}

const t1 =
  "RBT ran discrete trial training for manding with preferred items from 3:00 to 5:00 pm. Client mastered 8 of 10 trials for mands. Tacting animals 6 of 10. Followed 1-step instructions 9 of 10 with one gestural prompt. Parent updated at pickup.";
const t2 =
  "Session focused on manding. Client arrived late at 4:05 pm and was dysregulated for the first 15 minutes. Ran 6 trials of manding (4 correct). Session ended at 5:00 pm.";
const t3 =
  "Met with parent to review the home visual schedule and discuss bedtime routine strategies. Client was not present. Provided handouts on token economy.";

export const NOTE_SAMPLES: NoteSample[] = [
  {
    id: "n1",
    label: "Supports: full session documented",
    text: t1,
    context: { cpt: "97153", billedMinutes: 120, goals: "Mands for 10 preferred items independently", role: "RBT" },
    result: {
      verdict: "supports",
      confidence: 0.94,
      reasons: ["Direct 1:1 protocol work matches 97153.", "Documented time 3:00–5:00 pm matches the 120 minutes billed.", "Activity targets the treatment-plan manding goal."],
      spans: [spanOf(t1, "discrete trial training for manding"), spanOf(t1, "from 3:00 to 5:00 pm"), spanOf(t1, "8 of 10 trials for mands")],
    },
  },
  {
    id: "n2",
    label: "Partial: time does not match",
    text: t2,
    context: { cpt: "97153", billedMinutes: 120, goals: "Mands for 10 preferred items independently", role: "RBT" },
    result: {
      verdict: "partial",
      confidence: 0.86,
      reasons: ["Service type matches 97153 (manding trials).", "Note documents about 55 minutes (4:05–5:00 pm); 120 minutes were billed."],
      spans: [spanOf(t2, "arrived late at 4:05 pm"), spanOf(t2, "Session ended at 5:00 pm"), spanOf(t2, "Ran 6 trials of manding")],
    },
  },
  {
    id: "n3",
    label: "Does not support: wrong service",
    text: t3,
    context: { cpt: "97153", billedMinutes: 60, goals: "Mands for 10 preferred items independently", role: "RBT" },
    result: {
      verdict: "does_not_support",
      confidence: 0.91,
      reasons: ["97153 needs direct treatment with the client present; the note says the client was not present.", "The activity described is family guidance, which is billed as 97156."],
      spans: [spanOf(t3, "Client was not present"), spanOf(t3, "Met with parent to review the home visual schedule")],
    },
  },
];

export const VERDICT_LABEL: Record<Verdict, string> = {
  supports: "Supports",
  partial: "Partially supports",
  does_not_support: "Does not support",
};
