/**
 * The first-city tutorial's runner (M42): which card shows (a first-problem lesson ahead of the step
 * it interrupts), steps ticking themselves off, a card holding the game still while it's read and
 * flying the camera where it matters (once, when it first shows), leaving and coming back, and what
 * the player has opened that a step waits for. The steps themselves are `TUTORIAL` and
 * `TUTORIAL_EVENTS` in `tutorial.ts`.
 */
import type { Game } from '../game';
import { TUTORIAL, TUTORIAL_EVENTS, tutorialSaw, type TutorialStep } from './tutorial';
import { lessonBase, LESSON, type Lesson, type LessonBase } from './lessons';

export interface TutorialCardView {
  step: TutorialStep;
  /** The step's place (-1 for a first-problem lesson). */
  index: number;
  total: number;
  event: boolean;
  /** The lesson this card belongs to (Learn), if it's a lesson's. */
  lesson?: Lesson;
}

export class TutorialRunner {
  /** What the player has opened that a step waits for: the budget, the advisors, a coverage map. */
  readonly saw = new Set<string>();
  /** A first-problem lesson being shown, ahead of the step it interrupted. */
  event: TutorialStep | null = null;
  /** The card last shown (its id), so a new one pauses and moves the camera once. */
  private shownId: string | null = null;
  /** The coverage map the "Who is covered" step had the player open, put away once they have moved on. */
  private lessonMap: string | null = null;
  /** The speed a card held the game still from, given back once it's passed. */
  private held: Game['speed'] | null = null;
  /** The speed a new city's tutorial opened still from, until time is set going (`openStill`). */
  private opening: Game['speed'] | null = null;
  /** The speed the showing card will give back when passed (null: it didn't stop time). */
  get heldSpeed(): Game['speed'] | null {
    return this.held;
  }
  /** A lesson being played (Learn), its step, and the town as it found it. */
  lesson: Lesson | null = null;
  /** Hold the card as it is (test builds' pictures of each step): nothing ticks off or interrupts. */
  frozen = false;
  lessonStep = 0;
  base: LessonBase | null = null;

  constructor(private readonly g: Game) {}

  start(): void {
    this.event = null;
    const tutorialCity = this.g.city?.id ?? '';
    this.g.updateSettings({ tutorialStep: 0, tutorialCity, tutorialAway: false, tutorialSeen: [] });
  }

  /**
   * A new city opens still for its tutorial: "Let time run" is the card that sets it going, once the
   * homes have power and water (with the clock already running, its "press the space bar" stopped it,
   * and the first families came to a town with neither). The player may start it sooner; a tutorial left
   * or skipped, or that card skipped, starts it for them.
   */
  openStill(): void {
    if (this.g.net || this.g.pace === 0) return;
    this.opening = this.g.pace;
    this.g.setPace(0);
  }

  /** Time stands since the city opened: is it the player's, or due to start by itself? (`openStill`) */
  private startTime(): void {
    if (this.opening === null) return;
    const step = this.g.settings.tutorialStep;
    const over =
      step < 0 || this.g.settings.tutorialAway || step > TUTORIAL.findIndex((t) => t.id === 'time');
    if (this.g.pace === 0 && !this.g.net) {
      if (!over) return;
      this.g.setPace(this.opening);
    }
    this.opening = null;
  }

  /** Play a lesson (Learn) from its first step, on the town it opened. */
  startLesson(id: string): boolean {
    const l = LESSON.get(id);
    if (!l || !l.steps.length) return false;
    this.lesson = l;
    this.lessonStep = 0;
    this.base = lessonBase(this.g);
    this.event = null;
    this.check();
    return true;
  }

  /** The card to show now: a lesson's step, a first-problem lesson, or the running step (null: none). */
  card(): TutorialCardView | null {
    if (this.lesson) {
      const step = this.lesson.steps[this.lessonStep];
      return step
        ? { step, index: this.lessonStep, total: this.lesson.steps.length, event: false, lesson: this.lesson }
        : null;
    }
    if (!this.g.tutorialHere) return null;
    const event = this.interrupting();
    if (event) return { step: event, index: -1, total: TUTORIAL.length, event: true };
    const k = this.g.settings.tutorialStep;
    if (k < 0 || k >= TUTORIAL.length || this.g.settings.tutorialAway) return null;
    return { step: TUTORIAL[k]!, index: k, total: TUTORIAL.length, event: false };
  }

  /**
   * The first-problem lesson on show. It steps aside for a panel the tutorial asks for (the running step's, or the next
   * one's: it is ticked off a moment after the panel opens) and is back once that closes. It could come just as the
   * player pressed the money, and then the budget hid it: time stood still, and nobody said why.
   */
  private interrupting(): TutorialStep | null {
    const { panel, settings } = this.g;
    const k = settings.tutorialStep;
    const asked =
      !!panel &&
      k >= 0 &&
      !settings.tutorialAway &&
      (TUTORIAL[k]?.panel === panel || TUTORIAL[k + 1]?.panel === panel);
    return asked ? null : this.event;
  }

  /** Move on: a lesson is put away, or the step is passed (the last one finishes the tutorial). */
  next(): void {
    if (this.lesson) {
      this.lessonStep++;
      this.putPanelAway(this.lessonStep - 1);
      if (this.lessonStep >= this.lesson.steps.length) this.finishLesson();
      this.check();
      this.g.notify();
      return;
    }
    if (this.interrupting()) {
      this.event = null;
      this.check();
      this.g.notify();
      return;
    }
    if (!this.g.tutorialHere) return;
    const at = this.g.settings.tutorialStep;
    const next = at + 1;
    this.g.updateSettings({ tutorialStep: next >= TUTORIAL.length ? -1 : next });
    this.putMapAway(at, next);
    // The panel the passed card taught closes with it: any panel hides the cards that aren't about it, so
    // the tutorial seemed to end at the Taxes card, with the next one waiting behind the open budget.
    const panel = TUTORIAL[at]?.panel;
    if (panel && this.g.panel === panel && TUTORIAL[next]?.panel !== panel) this.g.openPanel(null);
    this.check();
  }

  /**
   * The steps `from` up to `to` are done. The map opened for the coverage step stays through the next card
   * (there is time to look at it), then goes: left on, it painted the town blue for the rest of the
   * tutorial. Only that map, and only if it is still the one showing.
   */
  private putMapAway(from: number, to: number): void {
    const step = TUTORIAL.findIndex((t) => t.id === 'coverage');
    const showing = this.g.overlay?.active ?? null;
    if (from <= step && to > step) this.lessonMap = showing;
    if (to <= step + 1 || !this.lessonMap) return;
    if (showing === this.lessonMap) this.g.overlay.set(null);
    this.lessonMap = null;
  }

  /**
   * A lesson's step `from` is done: the panel it stayed beside closes, unless the next card stays beside it too
   * (or is the last, which shows whatever is open). Left open it hid the next card, and the lesson seemed over.
   */
  private putPanelAway(from: number): void {
    const { steps } = this.lesson!;
    const panel = steps[from]?.panel;
    const next = steps[this.lessonStep];
    if (panel && this.g.panel === panel && next && this.lessonStep < steps.length - 1 && next.panel !== panel)
      this.g.openPanel(null);
  }

  /** Leave for now: the card goes, and "Continue the tutorial" brings it back at the same step. */
  leave(): void {
    this.event = null;
    this.g.updateSettings({ tutorialAway: true });
    this.check();
  }

  resume(): void {
    this.g.updateSettings({ tutorialAway: false });
    this.check();
  }

  end(): void {
    this.event = null;
    this.g.updateSettings({ tutorialStep: -1, tutorialAway: false });
    this.check();
  }

  /** A lesson played to its end: marked done for the Learn screen. */
  private finishLesson(): void {
    const l = this.lesson;
    this.lesson = null;
    if (l && !this.g.settings.lessonsDone.includes(l.id))
      this.g.updateSettings({ lessonsDone: [...this.g.settings.lessonsDone, l.id] });
  }

  /** Leave a lesson part way (Keep playing, or the menu). */
  endLesson(): void {
    this.lesson = null;
    this.check();
  }

  /** A card held the game still: time runs again as it was (unless the player has set it going). */
  private giveBack(): void {
    if (this.held !== null && this.g.pace === 0 && !this.g.net) this.g.setPace(this.held);
    this.held = null;
  }

  /**
   * Remember what the player has open now: called as panels, screens and data maps open (the game's
   * `notify`), so one opened and closed between two checks still counts (phase 6 end: advisors opened
   * and closed within the check's two seconds left the card waiting for good). A disaster the same, told as it strikes.
   */
  noteSeen(): void {
    const g = this.g;
    for (const k of tutorialSaw(g.panel, g.overlay?.active ?? null, g.screen)) this.saw.add(k);
    // (An earthquake is over within a second at the faster speeds, between two checks.)
    if (g.world.disasters.active.length) this.saw.add('disaster');
  }

  /**
   * Called with the game's guidance check: remember what the player opened, finish steps already
   * done, raise a first-problem lesson when its moment comes, and give each new card its pause and
   * camera once.
   */
  check(): void {
    const g = this.g;
    this.noteSeen();
    // (The next card, and the view it brings, wait for a finger to finish its road and for the answer to its price.)
    if (g.handsFull) return;
    // A lesson's steps tick themselves off as the tutorial's do (no first-problem lessons in one).
    if (this.lesson) {
      const from = this.lessonStep;
      while (this.lessonStep < this.lesson.steps.length && this.lesson.steps[this.lessonStep]!.done?.(g))
        this.lessonStep++;
      if (this.lessonStep > from) this.putPanelAway(from);
      if (this.lessonStep >= this.lesson.steps.length) this.finishLesson();
    }
    if (this.frozen) return;
    if (g.tutorialHere) this.checkTutorial();
    const card = this.card();
    const id = card?.step.id ?? null;
    if (id === this.shownId) return;
    this.shownId = id;
    this.giveBack();
    if (!card) return;
    if (card.step.pause && !g.net && g.pace > 0) {
      this.held = g.pace;
      g.setPace(0);
    }
    const pose = card.step.camera?.(g);
    if (pose) g.setCamera(pose, false);
    g.notify();
  }

  /**
   * The first-city tutorial's part of the check. (A lesson's town ticked its steps off, and the player's own city
   * was then past the road, the power and the water it still lacked.)
   */
  private checkTutorial(): void {
    const g = this.g;
    let step = g.settings.tutorialStep;
    while (step >= 0 && step < TUTORIAL.length && TUTORIAL[step]!.done?.(g)) step++;
    if (step !== g.settings.tutorialStep) {
      const from = g.settings.tutorialStep;
      g.updateSettings({ tutorialStep: step >= TUTORIAL.length ? -1 : step });
      this.putMapAway(from, step);
      g.audio?.play('good');
    }
    this.startTime();
    const running = g.settings.tutorialStep >= 0 && !g.settings.tutorialAway;
    if (!running) this.event = null;
    if (this.event?.done?.(g)) this.event = null;
    // First problems come once the city is running (from "Let time run": a fire in the first weeks burnt
    // a phone's small town down while that card waited for 40 residents, unexplained; phase 6 end), one
    // at a time, each once. (Not while a panel is open: no such card is on show then, so time stopped for one nobody
    // saw, and the budget the player had been asked to open stood there without a word.)
    const timeStep = TUTORIAL.findIndex((t) => t.id === 'time');
    if (running && !this.event && !g.panel && g.settings.tutorialStep >= timeStep) {
      const ev = TUTORIAL_EVENTS.find((e) => !g.settings.tutorialSeen.includes(e.id) && e.when?.(g));
      if (ev) {
        this.event = ev;
        g.updateSettings({ tutorialSeen: [...g.settings.tutorialSeen, ev.id] });
      }
    }
  }
}
