// What the pictures are of, and what the README expects them to be.
//
// This fork has no website (upstream's lived in `docs/` and had its own
// checks here against `site.js` and `style.css`). The screenshots under
// `docs/img/` remain because the README shows them, so what is still checked
// is that the shots cover the app's themes, that every image the README
// points at exists, and that nothing on disk is an orphan.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { SHOT_THEMES, SHOTS, shotPath } from "./scenarios";
import { THEMES } from "../themes";

const ROOT = path.resolve(process.cwd());
const IMG_DIR = path.join(ROOT, "docs/img");

/** Every `img/<section>/<name>.webp` the README points at. */
function referencedImages(): { file: string; rel: string }[] {
  const out: { file: string; rel: string }[] = [];
  for (const file of ["README.md"]) {
    const text = fs.readFileSync(path.join(ROOT, file), "utf8");
    for (const m of text.matchAll(/(?:docs\/)?img\/([a-z]+)\/([a-z0-9-]+)\.webp/g)) {
      out.push({ file, rel: `${m[1]}/${m[2]}.webp` });
    }
  }
  return out;
}

describe("the screenshots the README is built on", () => {
  it("shoots every theme the app ships, in the app's order", () => {
    // A theme with no shot is a blank card; a shot for a theme that no longer
    // exists is a file nothing will ever ask for.
    //
    // Order, not just membership: src/themes.ts groups the dark themes and
    // then the light ones, and the website's swatch row and the app's own
    // picker each render their list straight through. Ash and Ember were
    // appended to the end of the website's, which showed up as two dark
    // swatches stranded after the five light ones.
    expect([...SHOT_THEMES]).toEqual(THEMES.map((t) => t.id));
  });

  it("keeps the dark and light themes in unbroken runs", () => {
    // The grouping is what makes a row of thirteen swatches scannable, and it
    // is a property of src/themes.ts that nothing else was checking.
    const groups = THEMES.map((t) => t.group);
    const changes = groups.filter((g, i) => g !== groups[i - 1]);
    expect(changes, `themes change group ${changes.length} times: ${groups.join(", ")}`)
      .toHaveLength(2);
  });

  it("has the file behind every image the README points at", () => {
    const missing = referencedImages().filter(
      ({ rel }) => !fs.existsSync(path.join(IMG_DIR, rel)),
    );
    expect(missing, `referenced but not on disk: ${JSON.stringify(missing)}`).toEqual([]);
  });

  it("keeps no picture nothing asks for", () => {
    // Sixty of these accumulated across two redesigns — zen visuals for styles
    // the app had renamed, at a window size it no longer uses.
    const referenced = new Set(referencedImages().map((r) => r.rel));

    const onDisk: string[] = [];
    for (const section of fs.readdirSync(IMG_DIR)) {
      const dir = path.join(IMG_DIR, section);
      if (!fs.statSync(dir).isDirectory()) continue;
      for (const f of fs.readdirSync(dir)) onDisk.push(`${section}/${f}`);
    }

    // A shot this repo takes is allowed to sit unused — the README picks a
    // handful per section on purpose. A file no shot would produce is not.
    const takeable = new Set(
      SHOTS.flatMap((shot) => SHOT_THEMES.map((theme) => shotPath(shot, theme))),
    );
    const orphans = onDisk.filter((f) => !referenced.has(f) && !takeable.has(f));
    expect(orphans, `on disk but nothing takes or uses them: ${orphans.join(", ")}`).toEqual([]);
  });
});
