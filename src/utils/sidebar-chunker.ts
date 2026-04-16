/**
 * Sidebar chunker — splits sidebar content into page-sized chunks.
 *
 * Each chunk maps 1:1 to a page's `@left-middle` margin box via a
 * `position: running(sb-K)` element. Number of chunks is driven by
 * sidebar content volume, NOT by main page count:
 *   - short CV → 1 chunk → sidebar on page 1 only (matches Sioux p1 ref)
 *   - long CV whose sidebar overflows → 2+ chunks on pages 1..K
 *   - remaining pages (K+1..end) render with no sidebar, full-width main
 *     (matches Sioux p2 ref)
 *
 * Heights are rough estimates — mm constants are calibrated against
 * the stress sample.yaml. Cards are atomic: we never split a card
 * across chunks, so budget just compares card heights + gaps vs. the
 * per-chunk budget (142mm = 247mm content area − 95mm photo/logo top
 * reservation − 10mm bottom safety).
 */
import type { CollectionEntry } from "astro:content";

type CvData = CollectionEntry<"cv">["data"];

/** Atomic card identities — each card renders whole in one chunk. */
export type CardType = "details" | "skills" | "legend" | "hobbies";

// --- Calibration constants (single source of truth) ---
const CARD_HEADER_MM = 12; // h3 title + hr + ~1mm breathing room
const ROW_MM = 4.5; // typical details / skill / hobby row
const LEGEND_ROWS = 3; // fixed by Sioux spec
const LEGEND_ROW_MM = 5; // legend rows wrap → slightly taller
const CARD_GAP_MM = 4; // margin-top between adjacent cards

/** Usable card height per chunk. Must match `.sidebar-chunk` CSS padding-top/bottom. */
export const CHUNK_BUDGET_MM = 142;

interface CardMeta {
  type: CardType;
  heightMm: number;
}

function countDetailsRows(cv: CvData): number {
  let n = 0;
  if (cv.date_of_birth) n++;
  if (cv.nationality) n++;
  if (cv.languages?.length) n++;
  if (cv.experience_since !== undefined) n++;
  if (cv.highest_education) n++;
  if (cv.email) n++;
  return n;
}

function buildCardList(cv: CvData): CardMeta[] {
  const cards: CardMeta[] = [];

  const detailsRows = countDetailsRows(cv);
  if (detailsRows > 0) {
    cards.push({
      type: "details",
      heightMm: CARD_HEADER_MM + detailsRows * ROW_MM,
    });
  }

  if (cv.skills?.length) {
    cards.push({
      type: "skills",
      heightMm: CARD_HEADER_MM + cv.skills.length * ROW_MM,
    });
  }

  // Legend is always present (required by Sioux brand spec to explain gear icons)
  cards.push({
    type: "legend",
    heightMm: CARD_HEADER_MM + LEGEND_ROWS * LEGEND_ROW_MM,
  });

  if (cv.hobbies?.length) {
    cards.push({
      type: "hobbies",
      heightMm: CARD_HEADER_MM + cv.hobbies.length * ROW_MM,
    });
  }

  return cards;
}

/**
 * Split sidebar cards into chunks sized to fit CHUNK_BUDGET_MM per page.
 *
 * Returns at least one chunk. If a single card overshoots the budget
 * (e.g. very long Skills list), it still occupies a chunk alone —
 * pagedjs will clip overflow inside `@left-middle`; accept as edge case.
 */
export function splitSidebarChunks(cv: CvData): CardType[][] {
  const cards = buildCardList(cv);
  const chunks: CardType[][] = [];
  let current: CardType[] = [];
  let currentHeight = 0;

  for (const card of cards) {
    const gap = current.length > 0 ? CARD_GAP_MM : 0;
    const needed = currentHeight + gap + card.heightMm;

    if (needed > CHUNK_BUDGET_MM && current.length > 0) {
      // Seal current chunk, start fresh with this card
      chunks.push(current);
      current = [card.type];
      currentHeight = card.heightMm;
    } else {
      currentHeight += gap + card.heightMm;
      current.push(card.type);
    }
  }

  if (current.length > 0) chunks.push(current);
  // Defensive: if CV has zero cards (shouldn't happen — legend is always added),
  // still return one empty chunk so page 1 gets branded sidebar.
  return chunks.length > 0 ? chunks : [[]];
}
