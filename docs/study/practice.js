// Stable cards. The same index always retrieves the same problem and answer.
export const COUNT = 240,
  DAY = 86400000;
export function keyOf(c, t) {
  return c.id + "/" + t.id;
}
export function schedule(old, grade, now = Date.now()) {
  const period = old?.days || 0;
  const days =
    grade === 0
      ? 1 / 144
      : grade === 1
        ? Math.max(0.5, period * 1.25)
        : grade === 2
          ? Math.max(1, period * 2.35)
          : Math.max(4, period * 3.4);
  return {
    days: Math.min(365, days),
    due: now + Math.round(Math.min(365, days) * DAY),
    tries: (old?.tries || 0) + 1,
    streak: grade < 2 ? 0 : (old?.streak || 0) + 1,
    last: now,
    grade,
  };
}
export function stats(records, now = Date.now()) {
  const list = Object.values(records || {}),
    stable = list.filter((r) => r.streak >= 2 && r.due > now).length;
  return {
    seen: list.length,
    stable,
    due: list.filter((r) => r.due <= now).length,
    attempts: list.reduce((s, r) => s + r.tries, 0),
    next: Math.min(...list.map((r) => r.due)),
  };
}
export function nextCard(records = {}, now = Date.now()) {
  const due = Object.keys(records)
    .filter((i) => records[i].due <= now)
    .sort((a, b) => records[a].due - records[b].due);
  if (due.length) return +due[0];
  for (let i = 0; i < COUNT; i++) if (!Object.hasOwn(records, i)) return i;
  return -1;
}
export function interval(ms) {
  if (ms <= 0) return "Due now";
  if (ms < 3600000) return Math.max(1, Math.round(ms / 60000)) + " min";
  if (ms < DAY) return Math.round(ms / 3600000) + " h";
  return Math.round(ms / DAY) + " d";
}
const choose = (arr, i) => arr[i % arr.length];
function calc(id, k) {
  const a = 2 + (k % 15),
    b = 3 + Math.floor(k / 15),
    c = 2 + ((7 * k) % 11),
    d = 1 + ((3 * k) % 7);
  const fact = (n) => (n < 2 ? 1 : n * fact(n - 1));
  const r = (n) => Number(n.toFixed(5));
  switch (id) {
    case "cs1332-1":
      return [
        "In " +
          a +
          " + " +
          b +
          " × " +
          c +
          ", what sits at the root of the syntax tree? Evaluate the tree.",
        "Addition. The product " +
          b * c +
          " is its right child, so the value is " +
          (a + b * c) +
          ".",
      ];
    case "cs1332-2":
      return [
        "A table with " +
          b +
          " buckets uses key mod " +
          b +
          ". Where do " +
          a +
          " and " +
          (a + b * c) +
          " go?",
        "Both map to bucket " +
          (a % b) +
          ". The keys differ by a multiple of the bucket count and collide.",
      ];
    case "cs1332-3":
      return [
        "A complete bipartite graph has " +
          a +
          " left vertices and " +
          b +
          " right vertices. How many neighbor entries are stored for its undirected edges?",
        "There are " +
          2 * a * b +
          " entries. Each edge appears once at each end.",
      ];
    case "cs1332-4":
      return [
        "A query matches " +
          (a + c) +
          " documents for its first word and " +
          (b + c) +
          " for its second. If " +
          c +
          " contain both, how many contain either?",
        "The union contains " + (a + b + c) + ". Subtract the overlap once.",
      ];
    case "cs1332-5":
      return [
        "A depth-first traversal visits a root with " +
          a +
          " children, each with " +
          b +
          " leaf children. How many visits are needed to see each node once?",
        "1 + " +
          a +
          " + " +
          a +
          " × " +
          b +
          " = " +
          (1 + a + a * b) +
          " visits.",
      ];
    case "cs2110-2":
      return [
        "A shared array starts at byte " +
          a * 1024 +
          ". Its records have size " +
          c +
          " bytes. What is the address of zero-based record " +
          b +
          "?",
        "Start plus index times stride gives " + (a * 1024 + b * c) + ".",
      ];
    case "cs2110-3":
      return [
        "Two workers both read a counter at " +
          a +
          ". Each adds " +
          b +
          " and writes once. What is the difference between a lost update and serial execution?",
        "The race can leave " +
          (a + b) +
          ". Serialized updates give " +
          (a + 2 * b) +
          ". The lost increment is " +
          b +
          ".",
      ];
    case "cs2110-4":
      return [
        "A job takes " +
          a +
          " serial seconds and " +
          b * 4 +
          " parallelizable seconds on one core. With four equal workers and no overhead, what is the runtime?",
        "Only the parallel part divides by four. The total is " +
          (a + b) +
          " seconds.",
      ];
    case "cs2110-5":
      return [
        "A buffer contains " +
          a +
          " rows of " +
          b +
          " double-precision values. How many bytes cross the bus for one full copy?",
        "At eight bytes per value the transfer is " +
          8 * a * b +
          " bytes, excluding overhead.",
      ];
    case "math2106-1":
      return [
        "Start with (" +
          a +
          ", " +
          b +
          "). Each move adds 1 to the first value and subtracts 1 from the second. What invariant rules out (" +
          (a + 1) +
          ", " +
          b +
          ")?",
        "The sum is always " +
          (a + b) +
          ". The proposed target has sum " +
          (a + b + 1) +
          ".",
      ];
    case "math2106-3":
      return [
        "Is " +
          a +
          "x = " +
          a * b +
          " equivalent to x = " +
          b +
          " over the reals? Prove both directions.",
        "Yes. Divide by the nonzero factor " +
          a +
          " to get x = " +
          b +
          ". Substitution gives " +
          a * b +
          " in the reverse direction.",
      ];
    case "cs2051-1":
      return [
        "Evaluate the proposition “" +
          a +
          " is a divisor of " +
          b +
          " × " +
          c +
          ".”",
        "The remainder is " +
          ((b * c) % a) +
          ", so the proposition is " +
          ((b * c) % a === 0 ? "true." : "false."),
      ];
    case "cs2051-2":
      return [
        "Evaluate (“" +
          a +
          " is even”) AND (“" +
          b +
          " is divisible by three”).",
        "The terms are " +
          (a % 2 === 0) +
          " and " +
          (b % 3 === 0) +
          ". Their conjunction is " +
          (a % 2 === 0 && b % 3 === 0) +
          ".",
      ];
    case "cs2051-3":
      return [
        "Two routes cost " +
          a +
          " + " +
          c +
          " minutes and " +
          b +
          " + " +
          d +
          " minutes. What is the shortest path length?",
        "Compare " +
          (a + c) +
          " and " +
          (b + d) +
          ". The minimum is " +
          Math.min(a + c, b + d) +
          " minutes.",
      ];
    case "cs2051-4":
      return [
        "A directed chain runs from 0 to " +
          (a + b) +
          " in increasing steps of one. How many vertices, counting itself, can vertex " +
          a +
          " reach?",
        "The interval from " +
          a +
          " through " +
          (a + b) +
          " contains " +
          (b + 1) +
          " vertices.",
      ];
    case "math3012-1":
      return [
        "There are " +
          a +
          " colors and " +
          b +
          " shapes. How many distinct color–shape pairs can you enumerate?",
        a +
          " × " +
          b +
          " = " +
          a * b +
          ". Each color can accompany each shape.",
      ];
    case "math3012-2":
      return [
        "A lattice path uses " +
          a +
          " right and " +
          b +
          " up steps in any order. How many shortest paths exist?",
        "Choose the positions of the right steps. C(" +
          (a + b) +
          ", " +
          a +
          ") = " +
          Math.round(fact(a + b) / fact(a) / fact(b)) +
          ".",
      ];
    case "math3012-3":
      return [
        "Choose an ordered pair from " +
          (a + b) +
          " distinct tasks. If " +
          a +
          " are prohibited in the first position and repetition is forbidden, how many choices survive?",
        b +
          " choices for the first task and " +
          (a + b - 1) +
          " for the second give " +
          b * (a + b - 1) +
          ".",
      ];
    case "math3012-4":
      return [
        "A search has " +
          a +
          " first choices, " +
          b +
          " next choices and " +
          c +
          " final choices per branch. How many leaves does it have?",
        "By multiplication, " + a * b * c + " leaves.",
      ];
    case "cs3510-1":
      return [
        "A search starts with " +
          a +
          " equally likely groups of " +
          b +
          " candidates. A test tells you the exact group. How much information does that give?",
        "The test reduces " +
          a * b +
          " possibilities to " +
          b +
          ". The information gain is log₂(" +
          a +
          ") ≈ " +
          r(Math.log2(a)) +
          " bits.",
      ];
    case "cs3510-2":
      return [
        "Which is nearer to (0,0), A = (" +
          a +
          ", " +
          c +
          ") or B = (" +
          b +
          ", " +
          d +
          ")?",
        "The squared distances are " +
          (a * a + c * c) +
          " and " +
          (b * b + d * d) +
          ". " +
          (a * a + c * c === b * b + d * d
            ? "They tie."
            : a * a + c * c < b * b + d * d
              ? "A is nearer."
              : "B is nearer."),
      ];
    case "cs3510-3":
      return [
        "A minimization search has a best cost of " +
          a +
          " and a lower bound of " +
          b +
          " for a branch. Can you prune it if you only need one optimum?",
        b >= a
          ? "Yes. No completion can strictly improve the current best."
          : "No. A better solution is still possible under this bound.",
      ];
    case "cs3510-4":
      return [
        "Rank documents with relevance scores " +
          a +
          ", " +
          b +
          " and " +
          c +
          " from highest to lowest. Identify any tie.",
        [a, b, c].sort((m, n) => n - m).join(", ") +
          ". " +
          (new Set([a, b, c]).size < 3
            ? "Equal scores share a rank."
            : "No tie."),
      ];
    case "cs3510-5":
      return [
        "Search A examines " +
          a +
          " candidates at " +
          c +
          " ms each. B examines " +
          b +
          " at " +
          d +
          " ms each. Which takes less time?",
        a * c +
          " ms versus " +
          b * d +
          " ms. " +
          (a * c === b * d
            ? "They tie."
            : a * c < b * d
              ? "A is faster."
              : "B is faster."),
      ];
    case "math1554-1":
      return [
        "R₁ = (1, " +
          a +
          ") and R₂ = (" +
          b +
          ", " +
          c +
          "). Replace R₂ by R₂ − " +
          b +
          "R₁.",
        "R₂ becomes (0, " + (c - a * b) + "). The first entry cancels.",
      ];
    case "math1554-2":
      return [
        "Write (" + a + ", " + b + ") in the ordered basis ((1,0), (1,1)).",
        "The coordinates are (" +
          (a - b) +
          ", " +
          b +
          "). The second coefficient sets the y coordinate.",
      ];
    case "math1554-3":
      return [
        "What is the cosine similarity of (" + a + ", 1) and (1, " + b + ")?",
        "The dot product is " +
          (a + b) +
          ". Divide by both lengths to obtain " +
          r((a + b) / Math.hypot(a, 1) / Math.hypot(b, 1)) +
          ".",
      ];
    case "math1554-4":
      return [
        "Contract the shared index of a " +
          a +
          " × " +
          c +
          " matrix and a " +
          c +
          " × " +
          b +
          " matrix. Give the output shape and products per entry.",
        a + " × " + b + ", with " + c + " products summed per entry.",
      ];
    case "math1554-5":
      return [
        "An input with " +
          a +
          " features is mapped into " +
          b +
          " features by a matrix acting on column vectors. What shape does the matrix need?",
        b + " rows and " + a + " columns.",
      ];
    case "math2551-1":
      return [
        "For r(t) = (" + a + "t, " + b + "t²), find the velocity at t = 2.",
        "Differentiate each component. The velocity is (" +
          a +
          ", " +
          4 * b +
          ").",
      ];
    case "math2551-2":
      return [
        "On z = x² + y², find the height at (" + a + ", " + b + ").",
        "Substitution gives " + (a * a + b * b) + ".",
      ];
    case "math2551-3":
      return [
        "For f = " +
          a +
          "x + " +
          b +
          "y, find the rate of change along the unit vector (3/5, 4/5).",
        "Dot the gradient with the direction. The rate is " +
          (3 * a + 4 * b) / 5 +
          ".",
      ];
    case "math2551-4":
      return [
        "Evaluate the vector field F(x,y) = (−y,x) at (" +
          a +
          ", " +
          b +
          "). How does it point relative to the radius?",
        "The vector is (" +
          -b +
          ", " +
          a +
          "). Its dot product with the radius is zero, so it is perpendicular.",
      ];
    case "math2552-1":
      return [
        "Given y′ = " + a + " and y(0) = " + b + ", find y(2).",
        "Integrate to obtain y(t) = " +
          a +
          "t + " +
          b +
          ". Therefore y(2) = " +
          (2 * a + b) +
          ".",
      ];
    case "math2552-2":
      return [
        "If y′ = −" +
          a +
          "y and y = " +
          b +
          ", what is the instantaneous rate?",
        "The rate is " + -a * b + " units per unit time.",
      ];
    case "math2552-3":
      return [
        "Two coupled quantities satisfy x′ = y − x and y′ = x − y. At (" +
          a +
          ", " +
          b +
          "), find both rates.",
        "The rates are (" + (b - a) + ", " + (a - b) + "). Their sum is zero.",
      ];
    case "math2552-4":
      return [
        "Take one Euler step from y = " +
          a +
          " with slope " +
          b +
          " and step size 0.1.",
        "The next value is y + h × slope = " + r(a + 0.1 * b) + ".",
      ];
    case "phys2211-1":
      return [
        "Starting at " +
          a +
          " m/s with constant acceleration " +
          b +
          " m/s², how far do you travel in 2 s?",
        "Use v₀t + at²/2. The displacement is " + (2 * a + 2 * b) + " m.",
      ];
    case "phys2211-2":
      return [
        "A " +
          a +
          " kg cart accelerates at " +
          b +
          " m/s². What net force acts on it?",
        "F = ma = " + a * b + " N in the direction of acceleration.",
      ];
    case "phys2211-3":
      return [
        "A " +
          a +
          " kg cart moving at " +
          b +
          " m/s stops. What impulse acts on it along the original direction?",
        "Impulse is the change in momentum, " + -a * b + " N·s.",
      ];
    case "phys2211-4":
      return [
        "A measured length is " +
          a +
          " cm and the reference is " +
          b +
          " cm. Find absolute error.",
        "The magnitude of the difference is " + Math.abs(a - b) + " cm.",
      ];
    case "math3740-1":
      return [
        "Prior odds are 1 to " +
          a +
          ". A measurement has likelihood ratio " +
          b +
          ". Find the posterior probability.",
        "The posterior odds are " +
          b +
          " to " +
          a +
          ", so the probability is " +
          r(b / (a + b)) +
          ".",
      ];
    case "math3740-2":
      return [
        "An urn has " +
          a +
          " red and " +
          b +
          " blue balls. Under uniform sampling what is the chance of red on one draw?",
        a +
          " of " +
          (a + b) +
          " possible outcomes are red, giving " +
          r(a / (a + b)) +
          ".",
      ];
    case "math3740-3":
      return [
        "Find the population variance of the two observations " +
          a +
          " and " +
          b +
          ".",
        "Each is half the gap from the mean. The variance is " +
          (a - b) ** 2 / 4 +
          ".",
      ];
    case "math3740-6":
      return [
        "Of " +
          (a + b) +
          " visitors who opened a lesson, " +
          a +
          " finished it. Find the completion rate conditional on opening.",
        r((100 * a) / (a + b)) +
          "%. The denominator is the number who opened it.",
      ];
    case "vip2601-1":
      return [
        "Each job needs " +
          a +
          " cores for " +
          b +
          " hours. What allocation covers three jobs?",
        "Three jobs require " +
          3 * a * b +
          " core-hours. Running them simultaneously needs " +
          3 * a +
          " cores.",
      ];
    default:
      return null;
  }
}

const tasks = [
  [
    "Explain the main claim in your own words.",
    "Give the idea first, then one mechanism.",
  ],
  [
    "Give a concrete example and explain why it fits.",
    "Match a detail of your example to a specific statement in the reading.",
  ],
  [
    "Describe a common misunderstanding and correct it.",
    "Point out a condition a mistaken explanation would overlook.",
  ],
  [
    "Predict what would change if an important condition were removed.",
    "Name the condition, then separate the prediction from the source facts.",
  ],
  [
    "How would you check whether an example actually illustrates this idea?",
    "State a criterion and something observable that would satisfy it.",
  ],
  [
    "Sketch a diagram of the relationships. What do the arrows mean?",
    "Label at least two elements and explain each connection.",
  ],
  [
    "Distinguish what the source states from what a reader might infer.",
    "Give one explicit statement and one inference. Explain the difference.",
  ],
  [
    "Make a counterexample to an overgeneralization.",
    "Name the overgeneralization, then describe where it fails.",
  ],
  [
    "Identify a decision that depends on this concept. What evidence matters?",
    "Name both a decision and the observation that would affect it.",
  ],
  [
    "Explain how to recognize this idea in a new setting.",
    "Specify a distinguishing feature and what it rules out.",
  ],
  [
    "Formulate a question that would reveal a gap in understanding. Answer it.",
    "Use a question that demands a reason, then give that reason.",
  ],
  [
    "Build a short chain of reasoning from the reading to a conclusion.",
    "Check every step against the source and flag any extra assumption.",
  ],
  [
    "Describe a boundary case. Does the explanation still hold?",
    "Justify the boundary using the conditions in the source.",
  ],
  [
    "Translate the key point into an analogy and say where the analogy breaks.",
    "Map the main relationship and identify one limit.",
  ],
  [
    "What evidence could make you revise an explanation of this concept?",
    "Identify a testable claim and a competing interpretation.",
  ],
  [
    "Reconstruct the example from memory. What can be changed without losing the idea?",
    "Separate the features that matter from incidental details.",
  ],
  [
    "How could you use this idea to diagnose an error?",
    "Describe the error, the clue and the correction.",
  ],
  [
    "Explain this concept without using its name.",
    "Include the defining relationship and one detail specific to this lesson.",
  ],
  [
    "Describe a second application with different inputs or circumstances.",
    "Connect the new situation to one explicit part of the source.",
  ],
  [
    "Connect the concept to an earlier step in the course. Why is that step useful?",
    "Name what the earlier step supplies, then state how it is used.",
  ],
];
const contexts = [
  "A classmate missed this lesson.",
  "You have one minute at the board.",
  "Someone disputes the example in your notes.",
  "A teammate has to apply this for the first time.",
  "You are reviewing a written solution for a mistake.",
  "You are writing a short answer for an exam.",
  "You are explaining a diagram without its labels.",
  "You need to defend a design or interpretation.",
  "You are comparing two possible explanations.",
  "A student has memorized the definition but cannot use it.",
  "You need a precise explanation for a lab notebook.",
  "You are teaching someone who knows only the prerequisite ideas.",
];
export function card(course, t, index) {
  const quantitative = calc(t.id, index);
  if (quantitative && index % 6 !== 0)
    return { type: "Worked problem", q: quantitative[0], a: quantitative[1] };
  const source = [t.text, t.example, ...(t.materials || []).map((x) => x.text)]
    .filter(Boolean)
    .join(" ");
  const facts = [
    ...new Set(
      source
        .split(/(?<=[.!?])\s+|\n+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 24 && s.length <= 540),
    ),
  ];
  if (!facts.length) facts.push(source.slice(0, 440));
  const fact = choose(facts, Math.floor(index / 3));
  const words = [
    ...new Set(fact.match(/[\p{L}][\p{L}\p{N}-]{4,}/gu) || []),
  ].filter(
    (x) =>
      !/^(?:where|their|which|there|about|these|would|could|while|because|other|after|before|using|should|through|those|between|during|every|without|above|below|under|being|always|given)$/i.test(
        x,
      ),
  );
  if (!index)
    return {
      type: "Free recall",
      q:
        "What is the central idea of " +
        t.title +
        "? Explain it before looking at the notes.",
      a: t.text.slice(0, 560),
      evidence: t.example?.slice(0, 420),
    };
  if (
    index % 3 === 1 &&
    Math.floor(index / 3) < facts.length * 4 &&
    words.length > Math.floor(index / 3 / facts.length)
  ) {
    const answer = words[Math.floor(index / 3 / facts.length)];
    return {
      type: "Missing term",
      q: fact.split(answer).join("_____"),
      a: answer,
      evidence: fact,
    };
  }
  const others = course.topics.filter((x) => x.id !== t.id && !x.readOnly),
    peer = choose(others, Math.floor(index / 5));
  if (peer && index % 5 === 2 && index < others.length * 20) {
    const action = choose(
      [
        "What changes between the two ideas?",
        "Where could the two ideas be confused?",
        "Give an example of each.",
        "How could they be used together?",
      ],
      Math.floor(index / 5 / others.length),
    );
    return {
      type: "Connect concepts",
      q: "Compare " + t.title + " and " + peer.title + ". " + action,
      a:
        t.title +
        " — " +
        t.text.slice(0, 300) +
        "\n\n" +
        peer.title +
        " — " +
        peer.text.slice(0, 300),
      rubric: "Describe both ideas precisely and explain their relationship.",
    };
  }
  const [question, rubric] = tasks[(index * 7) % tasks.length];
  const context = contexts[Math.floor(index / tasks.length)];
  const target = choose(
    words.filter((w) => w.length >= 7),
    Math.floor(index / 2),
  );
  return {
    type: "Self-explanation",
    q:
      context +
      " " +
      question +
      (target
        ? " Focus on “" + target + "” in " + t.title + "."
        : " Use " + t.title + "."),
    a: fact,
    evidence: t.example && t.example !== fact ? t.example.slice(0, 380) : "",
    rubric,
  };
}
