import type { Fix, Problem, ProblemStatus, Profile, Setup, Topic, Vote } from "./types";

/**
 * DEMO DATA. Every row here has isDemo = true and is labelled "Demo" in the UI.
 * These rows are also in supabase/seed.sql. Remove them with:
 *   delete from problems where is_demo = true;
 */

const BASE = Date.UTC(2026, 0, 5);

export const demoProfiles: Profile[] = [
  { id: "dp1", handle: "maya", displayName: "Maya Chen", avatarUrl: null, role: "user" },
  { id: "dp2", handle: "tomas", displayName: "Tomas Wagner", avatarUrl: null, role: "user" },
  { id: "dp3", handle: "priya", displayName: "Priya Nair", avatarUrl: null, role: "user" },
  { id: "dp4", handle: "kenji", displayName: "Kenji Sato", avatarUrl: null, role: "user" },
  { id: "dp5", handle: "amara", displayName: "Amara Okafor", avatarUrl: null, role: "user" },
  { id: "dp6", handle: "lena", displayName: "Lena Fischer", avatarUrl: null, role: "user" },
  { id: "dp7", handle: "sam", displayName: "Sam Rivera", avatarUrl: null, role: "user" },
  { id: "dp8", handle: "noah", displayName: "Noah Patel", avatarUrl: null, role: "user" },
  { id: "demo-admin", handle: "fixtree-team", displayName: "FixTree Team", avatarUrl: null, role: "admin" },
];

const setup = (os: string, board: string, version: string): Setup => ({
  os: os || null,
  board: board || null,
  version: version || null,
});

function daysAgo(days: number): string {
  return new Date(BASE + days * 24 * 60 * 60 * 1000).toISOString();
}

interface ProblemSeed {
  title: string;
  topic: Topic;
  details: string;
  setup: Setup;
  tags: string[];
  author: string;
  days: number;
  status?: ProblemStatus;
}

const problemSeeds: ProblemSeed[] = [
  {
    title: "Next.js build fails: Module not found '@/components/Button'",
    topic: "coding",
    details:
      "The dev server works, but `next build` stops with: Module not found: Can't resolve '@/components/Button'. The file exists at src/components/Button.tsx. I copied the tsconfig from an older project.",
    setup: setup("Windows 11", "", "Next.js 16.5"),
    tags: ["nextjs", "typescript", "build"],
    author: "dp1",
    days: 2,
  },
  {
    title: "Supabase insert fails with 'new row violates row-level security policy'",
    topic: "coding",
    details:
      "I am signed in on the client, but inserting into `problems` returns 42501. The table has RLS on. I expect the signed-in user to be able to post.",
    setup: setup("macOS 14", "", "Supabase JS 2"),
    tags: ["supabase", "rls", "sql"],
    author: "dp4",
    days: 4,
  },
  {
    title: "React useEffect runs twice on mount in development",
    topic: "coding",
    details:
      "A fetch runs twice, so my API gets two requests. It only happens with `npm run dev`. React 19 and Next.js App Router.",
    setup: setup("Windows 11", "", "React 19"),
    tags: ["react", "hooks", "nextjs"],
    author: "dp3",
    days: 6,
  },
  {
    title: "TypeScript: Object is possibly 'undefined' on an optional field",
    topic: "coding",
    details:
      "Strict mode is on. I read `user.profile.name` and TypeScript stops the build. The value is there at runtime. I do not want to use `any`.",
    setup: setup("Ubuntu 24.04", "", "TypeScript 5"),
    tags: ["typescript", "strict"],
    author: "dp7",
    days: 8,
  },
  {
    title: "npm install fails with ERESOLVE peer dependency conflict",
    topic: "coding",
    details:
      "After adding a test runner, `npm install` fails with ERESOLVE and asks for --force or --legacy-peer-deps. I would rather fix the real cause.",
    setup: setup("Windows 11", "", "npm 11"),
    tags: ["npm", "dependencies"],
    author: "dp8",
    days: 10,
  },
  {
    title: "Postgres query takes 4 seconds on a 2 million row table",
    topic: "coding",
    details:
      "A filter on `created_at` and `user_id` is slow. The table has 2M rows. No index except the primary key. Postgres 16 on Supabase.",
    setup: setup("Ubuntu 24.04", "", "Postgres 16"),
    tags: ["postgres", "performance", "index"],
    author: "dp2",
    days: 13,
  },
  {
    title: "Tailwind v4 classes do nothing after the upgrade",
    topic: "coding",
    details:
      "I followed the upgrade guide, but no utility class has any effect. The page is unstyled and the CSS file is empty in the network panel.",
    setup: setup("macOS 14", "", "Tailwind 4"),
    tags: ["tailwind", "css", "nextjs"],
    author: "dp6",
    days: 16,
  },
  {
    title: "Docker container exits with code 137 after a few minutes",
    topic: "coding",
    details:
      "The container runs fine, then stops with exit code 137. It happens during a large build step on a small cloud host.",
    setup: setup("Ubuntu 22.04", "", "Docker 27"),
    tags: ["docker", "memory", "linux"],
    author: "dp5",
    days: 20,
  },
  {
    title: "Arduino Nano not detected on Windows 11 (CH340 board)",
    topic: "electronics",
    details:
      "Device Manager shows an unknown USB device. The board is a clone with a CH340 chip. The same cable works with my phone.",
    setup: setup("Windows 11", "Arduino Nano", "IDE 2.3"),
    tags: ["arduino", "usb", "ch340"],
    author: "dp2",
    days: 3,
  },
  {
    title: "ESP32 keeps rebooting with 'brownout detector was triggered'",
    topic: "electronics",
    details:
      "The board works on USB, then reboots every few seconds when the WiFi radio starts. Serial shows brownout messages.",
    setup: setup("Windows 11", "ESP32 DevKit v1", "ESP-IDF 5"),
    tags: ["esp32", "power", "wifi"],
    author: "dp4",
    days: 5,
  },
  {
    title: "I2C LCD shows black boxes only",
    topic: "electronics",
    details:
      "A 16x2 LCD with an I2C backpack powers on, but each cell shows a black box. The backlight works. I used the standard LiquidCrystal_I2C example.",
    setup: setup("", "Arduino Uno R3", ""),
    tags: ["lcd", "i2c", "arduino"],
    author: "dp7",
    days: 7,
  },
  {
    title: "Servo jitters and the Arduino resets when the servo moves",
    topic: "electronics",
    details:
      "One SG90 servo is powered from the Arduino 5V pin. It twitches and sometimes the board restarts. USB powered.",
    setup: setup("", "Arduino Uno R3", ""),
    tags: ["servo", "power", "arduino"],
    author: "dp1",
    days: 9,
  },
  {
    title: "Soldering iron tip will not take solder",
    topic: "electronics",
    details:
      "The tip is black and solder balls up instead of wetting. The iron heats up and the temperature dial works.",
    setup: setup("", "", ""),
    tags: ["soldering", "tools"],
    author: "dp3",
    days: 12,
  },
  {
    title: "Multimeter reads 0 V on a circuit that should have 5 V",
    topic: "electronics",
    details:
      "The USB supply is on and the board LED lights. The multimeter shows 0.00 V between VCC and GND. Battery was replaced last month.",
    setup: setup("", "", ""),
    tags: ["multimeter", "debugging"],
    author: "dp8",
    days: 15,
  },
  {
    title: "18650 battery pack drops to 2.9 V under load",
    topic: "electronics",
    details:
      "A 3S pack reads 12.4 V at rest, then falls to about 9 V when the motor starts. The cells are three years old and were not balanced recently.",
    setup: setup("", "3S 18650 pack", ""),
    tags: ["battery", "bms", "power"],
    author: "dp5",
    days: 18,
  },
];

export const demoProblems: Problem[] = problemSeeds.map((seed, index) => ({
  id: `demo-${index + 1}`,
  authorId: seed.author,
  title: seed.title,
  details: seed.details,
  topic: seed.topic,
  setup: seed.setup,
  tags: seed.tags,
      status: seed.status ?? ((index % 5 === 0 ? "solved" : "open") as ProblemStatus),
    isDemo: true,
    createdAt: daysAgo(seed.days),
    updatedAt: daysAgo(seed.days),
  }));

interface FixSeed {
  problem: number;
  title: string;
  steps: string[];
  author: string;
  /** Global fix number of the parent fix (1-based), for follow-up branches. */
  parent?: number;
  days: number;
}

const fixSeeds: FixSeed[] = [
  // 1 Next.js alias
  {
    problem: 1,
    title: "Add the paths alias to tsconfig.json and restart the build",
    steps: [
      "Open tsconfig.json.",
      "Make sure compilerOptions.paths has \"@/*\": [\"./src/*\"].",
      "Delete the .next folder.",
      "Run npm run build again.",
    ],
    author: "dp6",
    days: 2,
  },
  {
    problem: 1,
    title: "Use a relative import to confirm the alias is the cause",
    steps: [
      "Change the failing import to ./components/Button.",
      "Run npm run build.",
      "If it passes, the alias is missing; if it fails, the file path is wrong.",
    ],
    author: "dp3",
    days: 2,
  },
  {
    problem: 1,
    title: "Clear node_modules and reinstall (did not help)",
    steps: ["Delete node_modules and package-lock.json.", "Run npm install.", "Run npm run build."],
    author: "dp1",
    parent: 2,
    days: 1,
  },
  // 2 RLS
  {
    problem: 2,
    title: "Add an insert policy that checks auth.uid()",
    steps: [
      "In the Supabase dashboard open Authentication -> Policies for the table.",
      "Add a policy for INSERT with: with check (author_id = auth.uid()).",
      "Make sure the client sends author_id: (await supabase.auth.getUser()).data.user.id.",
      "Reload the page and insert again.",
    ],
    author: "dp4",
    days: 4,
  },
  {
    problem: 2,
    title: "Confirm the session exists on the server, not only in the browser",
    steps: [
      "Log the result of supabase.auth.getUser() on the server.",
      "Pass the user id from the server component into the insert.",
      "Check the anon key is the project key and not a publishable placeholder.",
    ],
    author: "dp5",
    days: 3,
  },
  // 3 useEffect
  {
    problem: 3,
    title: "This is React Strict Mode running effects twice on purpose",
    steps: [
      "Open next.config.ts.",
      "Keep reactStrictMode on so real bugs show up.",
      "Make the effect safe to run twice with an AbortController or a cancelled flag.",
    ],
    author: "dp2",
    days: 6,
  },
  {
    problem: 3,
    title: "Turn off Strict Mode to remove the double run (not recommended)",
    steps: ["Set reactStrictMode: false in next.config.ts.", "Restart npm run dev."],
    author: "dp7",
    days: 5,
  },
  // 4 Optional field
  {
    problem: 4,
    title: "Check the optional value before you read it",
    steps: [
      "Use optional chaining: user.profile?.name.",
      "Give a fallback: ?? 'Anonymous'.",
      "If the value must exist, validate the object once at the data boundary with zod.",
    ],
    author: "dp3",
    days: 8,
  },
  // 5 ERESOLVE
  {
    problem: 5,
    title: "Upgrade the conflicting peer package instead of forcing the install",
    steps: [
      "Read the first line of the ERESOLVE error: it names the package and the wanted range.",
      "Run npm view <package> peerDependencies to see the range.",
      "Upgrade the package that owns the peer (for example @types/node) to a supported version.",
      "Run npm install again.",
    ],
    author: "dp8",
    days: 10,
  },
  {
    problem: 5,
    title: "Use --legacy-peer-deps as a temporary workaround",
    steps: [
      "Run npm install --legacy-peer-deps.",
      "Write a note in the repo so the next person knows why.",
      "Remove the flag once the peer is upgraded.",
    ],
    author: "dp6",
    days: 9,
  },
  // 6 Postgres
  {
    problem: 6,
    title: "Add a composite index that matches the filter",
    steps: [
      "Run EXPLAIN ANALYZE on the query and look for Seq Scan.",
      "Create the index: create index on events (user_id, created_at desc).",
      "Run ANALYZE events.",
      "Run EXPLAIN ANALYZE again and confirm an Index Scan.",
    ],
    author: "dp2",
    days: 13,
  },
  {
    problem: 6,
    title: "Limit the time range so the index can do less work",
    steps: [
      "Add a where clause with created_at > now() - interval '30 days'.",
      "Paginate with a keyset (created_at, id) instead of OFFSET.",
    ],
    author: "dp4",
    days: 11,
  },
  // 7 Tailwind v4
  {
    problem: 7,
    title: "Import the Tailwind v4 CSS entry and check the build loader",
    steps: [
      "Put @import \"tailwindcss\"; at the top of globals.css.",
      "Import globals.css in the root layout.",
      "With Next.js and Turbopack, add the @tailwindcss/turbopack CSS rule in next.config.ts.",
      "Restart the dev server and hard reload.",
    ],
    author: "dp6",
    days: 16,
  },
  {
    problem: 7,
    title: "Remove the old postcss.config.js from v3",
    steps: [
      "Delete postcss.config.js if it only lists tailwindcss and autoprefixer.",
      "Update tailwindcss and the framework plugin to the same major version.",
      "Restart the dev server.",
    ],
    author: "dp1",
    days: 14,
  },
  // 8 Docker 137
  {
    problem: 8,
    title: "Raise the container memory limit or reduce the build memory",
    steps: [
      "Check the exit code: 137 means SIGKILL, usually the OOM killer.",
      "Run docker stats while the build runs.",
      "Raise the memory limit for the container or the build step.",
      "If you cannot raise it, run the build outside the container.",
    ],
    author: "dp5",
    days: 20,
  },
  {
    problem: 8,
    title: "Set NODE_OPTIONS=--max-old-space-size lower (did not help)",
    steps: [
      "Set NODE_OPTIONS=--max-old-space-size=512.",
      "Rebuild the image.",
    ],
    author: "dp8",
    parent: 15,
    days: 19,
  },
  // 9 CH340
  {
    problem: 9,
    title: "Install the CH340 driver and pick the right COM port",
    steps: [
      "Download the CH340 driver from the chip vendor (wch-ic.com) and install it.",
      "Unplug and replug the board.",
      "Open Device Manager and confirm the port appears under Ports (COM & LPT).",
      "Select that COM port in the Arduino IDE.",
    ],
    author: "dp2",
    days: 3,
  },
  {
    problem: 9,
    title: "Use a cable that carries data, not a charge-only cable",
    steps: [
      "Try a cable that is known to transfer files.",
      "Look for a new COM port in Device Manager after you plug it in.",
    ],
    author: "dp7",
    days: 2,
  },
  // 10 ESP32 brownout
  {
    problem: 10,
    title: "Power the ESP32 from a supply that can deliver 500 mA peaks",
    steps: [
      "Do not power the board from a weak USB port or a small battery.",
      "Use a 5 V supply rated at 1 A or more.",
      "Add a 470 uF electrolytic capacitor between 3V3 and GND close to the board.",
      "Test WiFi again.",
    ],
    author: "dp4",
    days: 5,
  },
  {
    problem: 10,
    title: "Lower the WiFi transmit power in software",
    steps: [
      "Call WiFi.setTxPower(WIFI_POWER_8_5dBm) after WiFi.mode().",
      "Rebuild and watch the serial monitor for brownout messages.",
    ],
    author: "dp3",
    days: 4,
  },
  // 11 LCD
  {
    problem: 11,
    title: "Turn the contrast potentiometer on the I2C backpack",
    steps: [
      "Power the LCD.",
      "Turn the small blue potentiometer with a screwdriver until the boxes fade and text appears.",
      "If nothing changes, check that the backpack has 5 V and GND.",
    ],
    author: "dp7",
    days: 7,
  },
  {
    problem: 11,
    title: "Scan the I2C bus and use the address that answers",
    steps: [
      "Run the I2C scanner sketch.",
      "Read the address from the serial monitor: 0x27 and 0x3F are common.",
      "Use that address in lcd.begin(16, 2, address).",
    ],
    author: "dp2",
    days: 6,
  },
  // 12 Servo
  {
    problem: 12,
    title: "Give the servo its own 5 V supply and a common ground",
    steps: [
      "Connect the servo red wire to a separate 5 V supply rated for the stall current.",
      "Connect the servo ground and the Arduino ground together.",
      "Keep the signal wire on the Arduino pin.",
      "Add a 470 uF capacitor across the servo supply.",
    ],
    author: "dp1",
    days: 9,
  },
  {
    problem: 12,
    title: "Add a delay between movements to lower the current spike (partial fix)",
    steps: ["Move the servo in steps of 10 degrees.", "Add delay(20) between steps."],
    author: "dp8",
    parent: 23,
    days: 8,
  },
  // 13 Soldering
  {
    problem: 13,
    title: "Clean the tip, add flux and tin it again",
    steps: [
      "Set the iron to about 330 C.",
      "Wipe the tip on brass wool or a damp sponge.",
      "Dip the tip in rosin flux and melt fresh solder on all sides.",
      "If the tip stays black, replace it.",
    ],
    author: "dp3",
    days: 12,
  },
  {
    problem: 13,
    title: "Replace the tip (a black oxidised tip will not recover)",
    steps: ["Let the iron cool.", "Fit a new tip.", "Tin the new tip before the first joint."],
    author: "dp6",
    days: 11,
  },
  // 14 Multimeter
  {
    problem: 14,
    title: "Check the meter fuse and the range setting",
    steps: [
      "Set the dial to DC voltage, 20 V range.",
      "Touch the black probe to GND and the red probe to VCC.",
      "If it still reads 0, open the meter and check the small fuse.",
      "Test the probes on a known battery.",
    ],
    author: "dp8",
    days: 15,
  },
  {
    problem: 14,
    title: "Press the probe tips into the pads, not the solder mask",
    steps: ["Use fine tips.", "Measure on a component leg or a through-hole pad."],
    author: "dp5",
    days: 14,
  },
  // 15 Battery pack
  {
    problem: 15,
    title: "Balance the cells and test each one under load",
    steps: [
      "Charge the pack with a balance charger.",
      "Measure each cell after a 10 minute rest: they should be within 0.05 V.",
      "Load test each cell at 1 A and compare the voltage sag.",
      "Replace any cell that sags far below the others.",
    ],
    author: "dp5",
    days: 18,
  },
  {
    problem: 15,
    title: "Check the BMS wiring and the main leads",
    steps: [
      "Measure at the BMS output, not only at the pack terminals.",
      "Look for a hot or loose main lead.",
      "Confirm the BMS continuous current rating is above the motor current.",
    ],
    author: "dp2",
    days: 17,
  },
  {
    problem: 15,
    title: "Replace all cells with matched new ones",
    steps: [
      "Buy cells from the same batch with the same capacity.",
      "Build the pack with a spot welder, not solder.",
      "Fit a new BMS and balance charge before the first use.",
    ],
    author: "dp4",
    parent: 29,
    days: 16,
  },
];

const fixIds = fixSeeds.map((seed, index) => `demo-${seed.problem}-fix-${index + 1}`);

export const demoFixes: Fix[] = fixSeeds.map((seed, index) => ({
  id: fixIds[index],
  problemId: `demo-${seed.problem}`,
  authorId: seed.author,
  parentFixId: seed.parent === undefined ? null : fixIds[seed.parent - 1],
  title: seed.title,
  steps: seed.steps,
  isDemo: true,
  createdAt: daysAgo(seed.days),
}));

interface VoteSeed {
  fix: number;
  worked: number;
  failed: number;
  setup: [string, string, string];
  note?: string;
}

const VOTE_SEEDS: VoteSeed[] = [
  { fix: 1, worked: 18, failed: 3, setup: ["Windows 11", "", "Next.js 16.5"], note: "The alias was missing. Build passed after the restart." },
  { fix: 1, worked: 6, failed: 1, setup: ["macOS 14", "", "Next.js 15"] },
  { fix: 2, worked: 9, failed: 2, setup: ["Windows 11", "", "Next.js 16.5"] },
  { fix: 3, worked: 2, failed: 11, setup: ["Windows 11", "", "Next.js 16.5"], note: "Still fails after a clean reinstall. The alias was the real problem." },
  { fix: 4, worked: 22, failed: 1, setup: ["macOS 14", "", "Supabase JS 2"], note: "The policy needed with check, not using." },
  { fix: 4, worked: 5, failed: 2, setup: ["Windows 11", "", "Supabase JS 2"] },
  { fix: 5, worked: 8, failed: 3, setup: ["macOS 14", "", "Supabase JS 2"] },
  { fix: 6, worked: 26, failed: 2, setup: ["Windows 11", "", "React 19"], note: "Confirmed: Strict Mode runs the effect twice in dev." },
  { fix: 6, worked: 4, failed: 1, setup: ["Ubuntu 24.04", "", "React 19"] },
  { fix: 7, worked: 3, failed: 12, setup: ["Windows 11", "", "React 19"], note: "Turning off Strict Mode hides the double fetch but not the real bug." },
  { fix: 8, worked: 14, failed: 1, setup: ["Ubuntu 24.04", "", "TypeScript 5"] },
  { fix: 9, worked: 11, failed: 2, setup: ["Windows 11", "", "npm 11"], note: "The conflict came from @types/node 20 against a tool that needs 22." },
  { fix: 10, worked: 4, failed: 5, setup: ["Windows 11", "", "npm 11"] },
  { fix: 11, worked: 16, failed: 1, setup: ["Ubuntu 24.04", "", "Postgres 16"], note: "Seq Scan changed to Index Scan, 4s to 40ms." },
  { fix: 12, worked: 5, failed: 2, setup: ["Ubuntu 24.04", "", "Postgres 16"] },
  { fix: 13, worked: 12, failed: 2, setup: ["macOS 14", "", "Tailwind 4"] },
  { fix: 14, worked: 6, failed: 3, setup: ["macOS 14", "", "Tailwind 4"] },
  { fix: 15, worked: 8, failed: 1, setup: ["Ubuntu 22.04", "", "Docker 27"], note: "The build needed 2 GB. Exit 137 stopped after the limit was raised." },
  { fix: 16, worked: 1, failed: 6, setup: ["Ubuntu 22.04", "", "Docker 27"], note: "Lowering the heap made the build fail sooner, not later." },
  { fix: 17, worked: 31, failed: 2, setup: ["Windows 11", "Arduino Nano", "IDE 2.3"], note: "Driver install fixed it. The board showed up as COM5." },
  { fix: 18, worked: 8, failed: 4, setup: ["Windows 11", "Arduino Nano", "IDE 2.3"] },
  { fix: 19, worked: 24, failed: 1, setup: ["", "ESP32 DevKit v1", "ESP-IDF 5"], note: "The capacitor alone fixed the resets." },
  { fix: 20, worked: 5, failed: 5, setup: ["", "ESP32 DevKit v1", "ESP-IDF 5"] },
  { fix: 21, worked: 19, failed: 2, setup: ["", "Arduino Uno R3", ""] },
  { fix: 22, worked: 10, failed: 1, setup: ["", "Arduino Uno R3", ""] },
  { fix: 23, worked: 21, failed: 1, setup: ["", "Arduino Uno R3", ""], note: "Separate supply plus common ground. No more resets." },
  { fix: 24, worked: 3, failed: 6, setup: ["", "Arduino Uno R3", ""] },
  { fix: 25, worked: 12, failed: 1, setup: ["", "", ""] },
  { fix: 26, worked: 2, failed: 3, setup: ["", "", ""] },
  { fix: 27, worked: 9, failed: 2, setup: ["", "", ""] },
  { fix: 28, worked: 3, failed: 2, setup: ["", "", ""] },
  { fix: 29, worked: 7, failed: 1, setup: ["", "3S 18650 pack", ""] },
  { fix: 30, worked: 4, failed: 3, setup: ["", "3S 18650 pack", ""] },
  { fix: 31, worked: 2, failed: 1, setup: ["", "3S 18650 pack", ""] },
];

export const demoVotes: Vote[] = VOTE_SEEDS.flatMap((seed) => {
  const votes: Vote[] = [];
  const total = seed.worked + seed.failed;
  for (let index = 0; index < total; index += 1) {
    const worked = index < seed.worked;
    const voteSetup = (() => {
      // Some votes come from a different setup, so ranking can differ per viewer.
      if (index === total - 1 && total > 3) {
        return setup(seed.setup[0] === "Windows 11" ? "Ubuntu 24.04" : "Windows 11", seed.setup[1], seed.setup[2]);
      }
      return setup(seed.setup[0], seed.setup[1], seed.setup[2]);
    })();
    votes.push({
      fixId: fixIds[seed.fix - 1],
      userId: `demo-voter-${seed.fix}-${index}`,
      worked,
      setup: voteSetup,
      note: index === 0 ? seed.note ?? null : null,
      createdAt: daysAgo(1 + (index % 9)),
    });
  }
  return votes;
});

export function demoProblemById(id: string): Problem | undefined {
  return demoProblems.find((problem) => problem.id === id);
}

export function demoProfileById(id: string): Profile | undefined {
  return demoProfiles.find((profile) => profile.id === id);
}

export const DEMO_COUNTS = {
  problems: demoProblems.length,
  fixes: demoFixes.length,
  votes: demoVotes.length,
};
