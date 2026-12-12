// Public catalogue. The index is a permanent ID referenced by legacy score rows.
export const problems = [
  {
    title: "Team handshakes",
    slug: "team-handshakes",
    level: "Easy",
    tags: ["Math", "Counting"],
    task: "There are x students. Each pair shakes hands once. How many handshakes take place?",
    bounds: [1, 10000, 0, 0],
    samples: [
      [6, 0, 15],
      [3, 0, 3],
    ],
    explain:
      "Six students each meet five others. Each handshake is counted twice, so the answer is 30 divided by 2.",
    idea: "Choose any two students out of x. Count ordered choices, then divide by two to remove the order.",
    solution: "return x * (x - 1) // 2",
    cost: "O(1)",
  },
  {
    title: "Clock shift",
    slug: "clock-shift",
    level: "Easy",
    tags: ["Math", "Simulation"],
    task: "A 24-hour clock reads x. What hour will it show after y hours? Return an hour from 0 through 23.",
    bounds: [0, 23, 0, 1000000],
    samples: [
      [22, 5, 3],
      [8, 24, 8],
    ],
    explain:
      "Starting at 22, two hours reach midnight. The three remaining hours bring the clock to 3.",
    idea: "A full day has no effect on the displayed hour. Keep the remainder after removing all full days.",
    solution: "return (x + y) % 24",
    cost: "O(1)",
  },
  {
    title: "Tile the border",
    slug: "tile-the-border",
    level: "Easy",
    tags: ["Geometry", "Counting"],
    task: "A courtyard measures x by y tiles. Count the tiles along its outer edge, including each corner exactly once.",
    bounds: [2, 10000, 2, 10000],
    samples: [
      [4, 5, 14],
      [2, 6, 12],
    ],
    explain:
      "Two rows of five cover the top and bottom. Each side contributes two more tiles.",
    idea: "Count the top and bottom rows in full. Each side is two tiles shorter because both corners have already been counted.",
    solution: "return 2 * y + 2 * (x - 2)",
    cost: "O(1)",
  },
  {
    title: "Sum of squares",
    slug: "sum-of-squares",
    level: "Medium",
    tags: ["Math", "Sequences"],
    task: "A lab builds x square sensor arrays with side lengths 1 through x. Return the total number of sensors across all arrays.",
    bounds: [1, 1000, 0, 0],
    samples: [
      [4, 0, 30],
      [5, 0, 55],
    ],
    explain:
      "The four arrays contain 1, 4, 9 and 16 sensors. Together they require 30.",
    idea: "The sum of the first x squares is x(x+1)(2x+1)/6. Verify it by subtracting the formula for x−1. The difference is x squared.",
    solution: "return x * (x + 1) * (2 * x + 1) // 6",
    cost: "O(1)",
  },
  {
    title: "Sync the beacons",
    slug: "sync-the-beacons",
    level: "Medium",
    tags: ["Number theory", "GCD"],
    task: "Two campus beacons blink together at second zero. They repeat every x and y seconds. Return the first positive second when they blink together again.",
    bounds: [1, 10000, 1, 10000],
    samples: [
      [6, 8, 24],
      [5, 15, 15],
    ],
    explain:
      "The first beacon blinks at 6, 12, 18 and 24. The second blinks at 8, 16 and 24.",
    idea: "Find the least common multiple. Euclid’s algorithm removes common factors before multiplying.",
    solution: "a, b = x, y\nwhile b:\n    a, b = b, a % b\nreturn x // a * y",
    cost: "O(log min(x, y))",
  },
  {
    title: "Signal distance",
    slug: "signal-distance",
    level: "Medium",
    tags: ["Bitwise", "Counting"],
    task: "Two devices store bit masks x and y. How many switches must be flipped to make the first mask equal the second? A flip changes one bit.",
    bounds: [0, 1000000, 0, 1000000],
    samples: [
      [10, 3, 2],
      [9, 9, 0],
    ],
    explain: "In binary, 1010 and 0011 differ at the first and last positions.",
    idea: "XOR marks exactly the bits that differ. Each iteration clears the lowest set bit.",
    solution:
      "z, count = x ^ y, 0\nwhile z:\n    z &= z - 1\n    count += 1\nreturn count",
    cost: "O(log(max(x, y) + 1))",
  },
  {
    title: "Relay code",
    slug: "relay-code",
    level: "Hard",
    tags: ["Number theory", "Bitwise"],
    task: "A relay starts at 1. At every hop, multiply its value by x and keep the remainder modulo 10007. Return the value after y hops. A hop count of zero leaves the value unchanged.",
    bounds: [0, 10006, 0, 1000000000],
    samples: [
      [3, 4, 81],
      [8, 0, 1],
    ],
    explain: "Four hops produce 3, 9, 27 and 81.",
    idea: "Use binary exponentiation. Each bit of y decides whether to multiply by the current power of x. Square the power at each step, reducing modulo 10007 throughout.",
    solution:
      "result = 1\nwhile y:\n    if y & 1:\n        result = result * x % 10007\n    x = x * x % 10007\n    y //= 2\nreturn result",
    cost: "O(log(y + 1))",
  },
  {
    title: "The last volunteer",
    slug: "last-volunteer",
    level: "Hard",
    tags: ["Simulation", "Recurrence"],
    task: "Volunteers numbered 1 through x stand in a circle. Count from 1, remove every y-th volunteer and resume counting at the next person. Return the number of the last volunteer left.",
    bounds: [1, 100000, 1, 100000],
    samples: [
      [5, 2, 3],
      [7, 3, 4],
    ],
    explain: "The volunteers leave in order 2, 4, 1, 5. Volunteer 3 remains.",
    idea: "Use zero-based positions. In a circle of size i, removing one person shifts the start by y. Restore the survivor’s position by adding y modulo i. Convert to one-based numbering at the end.",
    solution:
      "p = 0\nfor size in range(2, x + 1):\n    p = (p + y) % size\nreturn p + 1",
    cost: "O(x)",
  },
];
export const languages = {
  python: {
    label: "Python",
    starter: "def solve(x, y):\n    # Return your answer\n    return 0\n",
  },
  cpp: {
    label: "C++",
    starter:
      "#include <bits/stdc++.h>\nusing namespace std;\n\nlong long solve(long long x, long long y) {\n    return 0;\n}\n",
  },
  c: {
    label: "C",
    starter:
      "#include <stdio.h>\n\nlong long solve(long long x, long long y) {\n    return 0;\n}\n",
  },
  java: {
    label: "Java",
    starter:
      "class Solution {\n    static long solve(long x, long y) {\n        return 0;\n    }\n}\n",
  },
  javascript: {
    label: "JavaScript",
    starter: "function solve(x, y) {\n    return 0;\n}\n",
  },
};
export function validPair(n, x, y) {
  const [a, b, c, d] = problems[n].bounds;
  return (
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    x >= a &&
    x <= b &&
    y >= c &&
    y <= d
  );
}
