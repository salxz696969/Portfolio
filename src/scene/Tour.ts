import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { Euler, Group, Mesh, Quaternion, Vector3, type Object3D } from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { Car } from "./Car";
import type { FaceStyle } from "./FaceScreen";
import { AFTERNOON, EVENING, MORNING, NIGHT, daylightAt, type Daylight, type DaylightKey } from "./daylight";
import { CHAPTER_EVENT, type ChapterDetail } from "./chapter";
import { DRIVE_START, advanceTraffic, distanceAt, planDrive, progressAtStop, sampleDrive, type DrivePlan } from "./drivePath";
import { leadForSpeed, type PaceZone } from "./pacing";
import { ScrollPacer } from "./ScrollPacer";
import { MAP_STOPS, ROAD, ROAD_PLACES, roadHeight } from "./townLayout";
import { MAX_YAW, MIN_TILT, drivePace, roadTurn, shotAt, STANDARD } from "./driveCamera";
import { TownMap, onRoadSurface } from "./TownMap";
import { TownModels } from "./townModels";
import { newRoadPoint, type RoadPath } from "./roadPath";
import {
  approach,
  arc,
  clamp,
  damp,
  easeInOutCubic,
  easeInOutSine,
  easeOutCubic,
  lerp,
  locate,
  progressBetween,
  smoothstep,
  springTo,
  type Spring,
} from "./math";
import { deckPosition, type DeckDesign } from "./deckLayouts";
import { listPosition, loopOffset, railSide, spotAt, type Point } from "./projectRail";
import { SWIPE_TIME, swipeStroke, type SwipeFrame } from "./swipe";
import { HoloDeck, type DeckGroup, type HandTablet, type SceneFonts } from "./HoloDeck";
import { ModelRobot } from "./ModelRobot";
import { Robot } from "./Robot";
import { Stage, TAN_HALF_FOV, TOP_LAYER, type ScreenPoint } from "./Stage";
import { sceneBackdrop, scenePalette, setSceneAccent, type Palette } from "./palette";
import { ROBOT_CENTER_Y, ROBOT_HEIGHT, type TourRobot } from "./TourRobot";
import { disposeViewport, viewportHeight } from "./viewport";

gsap.registerPlugin(ScrollTrigger);

export interface RobotLines {
  greeting: string;
  tour: string;
  about: string;
  stack: string;
  projects: string;
  experience: string;
  contact: string;
}

export interface TourCopy {
  robot: RobotLines;
  stack: DeckGroup[];
  /** The names on the map's road signs. */
  places: { home: string; city: string };
}

export interface TourOptions {
  /** Element the WebGL canvas is created in (fixed, full viewport). */
  container: HTMLElement;
  /** Speech bubble that follows the robot's head. */
  bubble: HTMLElement;
  /** Backdrop faded in behind the road. */
  space: HTMLElement;
  copy: TourCopy;
  faceUrl: string;
  /** The loaded robot model; without it (or if it's unusable) the built-in robot is used. */
  robotModel?: GLTF;
  /** The loaded car model; without it (or if it's unusable) the built-in car is used. */
  carModel?: GLTF;
  /** What the robot's screen shows once it has booted. Defaults to the photo. */
  faceStyle?: FaceStyle;
  /** How the tech-stack hologram panels slide. */
  deckDesign?: DeckDesign;
  /**
   * Called every frame with the map's sky (its fog colour, 0xrrggbb) and how
   * much of the map shows, 0 to 1, so the page can tint its edges to match.
   */
  onSky?: (fog: number, presence: number) => void;
}

/** The model robot when a usable model was loaded, otherwise the built-in one. */
function createRobot(options: TourOptions): TourRobot {
  if (options.robotModel) {
    try {
      return new ModelRobot(options.robotModel, options.faceUrl, options.faceStyle);
    } catch (error) {
      console.warn("Robot model is unusable; using the built-in robot.", error);
    }
  }
  return new Robot(options.faceUrl, options.faceStyle);
}

/** The town's models, or undefined (the map uses plain shapes) if they are missing or unusable. */
function townModels(gltf: GLTF | undefined): TownModels | undefined {
  if (!gltf) return undefined;
  try {
    return new TownModels(gltf);
  } catch (error) {
    console.warn("Town models are unusable; using plain shapes.", error);
    return undefined;
  }
}

/** Road distance of each experience stop (home, the first on the map, has no card). */
const STOP_DISTANCES = MAP_STOPS.slice(1).map((stop) => stop.s);

/** How long the map takes to appear if the visitor reaches the road before it is built. */
const MAP_FADE_SECONDS = 0.6;

/** How long the map is warmed up for in one frame, in ms (`Tour.warmMap`). */
const WARM_SLICE_MS = 6;

/** Lets the page draw a frame between two pieces of work. */
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

/** Where the robot is at each step of the tour, in scroll order. */
const STATIONS = [
  "hero",
  "about",
  "ringIn",
  "ringOut",
  "railIn",
  "railOut",
  "carIn",
  "carOut",
  "contact",
] as const;

type Station = (typeof STATIONS)[number];

const ROBOT_DISTANCE = 10;
/** The scene's frame pacing (`Tour.frame`): up to 60 fps while anything moves, 30 fps this long after it all stops. */
const BUSY_SECONDS = 1.5;
const BUSY_INTERVAL = 1 / 75;
const IDLE_INTERVAL = 1 / 40;
const ABOUT_TURN_SECONDS = 0.6;
const RING_DISTANCE = 13;
const CAR_SCALE = 1.25;
const SEATED_SCALE = 0.56 * CAR_SCALE;
/** The car parks this far short of each landmark, so it stands just ahead of it. */
const LOOK_AHEAD = 1;
/** How far past the last landmark the drive ends. */
const DRIVE_TAIL = 40;
/** World units driven per viewport height of scrolling. */
const DRIVE_UNITS_PER_SCREEN = 140;
/** Camera distance from the car on a wide screen (further on narrow ones). */
const VIEW_DISTANCE = 36;
/** Where the car sits below the centre of the frame, as a share of half the frame height. */
const CAR_LOW = 0.4;
/** The highest the car may ride to clear the arrival banner (above the middle). */
const CAR_HIGHEST = -0.3;
/** Pixels between the car's spot on the road and the banner's top. */
const CAR_BANNER_GAP = 44;
/** Camera height while the road is on screen. */
const CAMERA_LIFT = 2;
/** How much of the bridge's rise the camera follows. */
const BRIDGE_FOLLOW = 0.8;
/** How quickly the car (and the camera) catch up with the scroll; lower is lazier. */
const DRIVE_RESPONSE = 3;
/** How quickly the camera's angle, distance and lens ease to the shot along the road (`driveCamera.ts`). */
const SHOT_RESPONSE = 1.6;
/** How quickly the camera turns with the road. */
const TURN_RESPONSE = 2.2;
/** The furthest the camera's turn may lag the road's (radians), so it never ends up looking from the road's left. */
const TURN_LAG = 0.3;
/** How far the camera banks into a turn per radian a second of turning, and at most. */
const BANK = 0.05;
const MAX_BANK = 0.035;
/** Driving fast, the camera falls back by up to this share of its distance (wide screens only). */
const SPEED_PULL = 0.08;
/** How high the robot jumps out of the seat before it stands up and leaves (world units). */
const CAR_CLEARANCE = 1;
/** Around this road speed the robot turns from the road to the camera as the car stops. */
const PARKED_SPEED = 0.6;
/**
 * How far the seated robot may turn its head (radians; π/2 is sideways).
 * A stop on a diagonal needs up to about 2.3 (the car heading away); with
 * the steering wheel dropped the head clears the cabin that far round.
 */
const HEAD_TURN_LIMIT = 2.5;
/**
 * A stop's card shows while the car is between this far before its sign and
 * this far past it (road units). The windows of neighbouring signs don't
 * overlap (SIGN_SPACING apart), so phones, where every card shares one spot,
 * show one at a time.
 */
const CARD_BEFORE = 12;
const CARD_AFTER = 8;
/** Seconds a card takes to pop up, and to go. */
const CARD_POP_IN = 0.3;
const CARD_POP_OUT = 0.2;
/** The robot on the projects line is this many times as tall as the line's slot is wide. */
const RAIL_ROBOT_HEIGHT = 1.6;
/** How far beside the line the robot stands, in slot widths, on the side of the screenshot. */
const RAIL_SIDE = 0.72;
/** Where on the screen the robot waits while the projects scroll past (fraction of its height). */
const RAIL_SCREEN_Y = 0.5;
const RAIL_TAIL = 0.68;
/**
 * On wide screens the robot stands on the text's side of the line instead,
 * in the middle of the gap between the line and the text.
 */
const RAIL_GAP = 0.5;
/** How far the robot on the line turns towards the screenshot beside it (radians). */
const RAIL_YAW = 0.55;
/** How quickly the robot catches up with the projects; lower is lazier. */
const RAIL_RESPONSE = 8;
/** ProjectGallery's event when a gallery moves on (the scene doesn't import React code). */
const GALLERY_STEP = "tour:gallery-step";
/** How quickly the screenshots on the robot's tablet slide to the gallery's (per second). */
const TABLET_SLIDE = 7;
/**
 * The robot over the open full-size viewer: its height as a share of the
 * screenshot's, where its middle is (in from the top right corner, as shares
 * of the screenshot), and its turn towards the picture.
 */
const VIEWER_ROBOT = { height: 0.34, right: 0.06, top: 0.18, yaw: -0.45 };
/** How much of the gap to its target Lenis closes each frame. */
const LENIS_LERP = 0.1;
/**
 * A section link's trip: the page speeds to the section (`base` plus
 * `perRootScreen` per √screen of the way, at most `max` seconds) while the
 * scene ignores what it passes. The 3D background fades out over the first
 * `fadeOut` of the way and back in over `fadeIn` seconds after, and the robot
 * surfs over to its new place, settling for `settle` seconds after arrival.
 */
const TRIP = { base: 0.45, perRootScreen: 0.12, max: 0.95, fadeOut: 0.3, fadeIn: 0.35, settle: 0.7, settleResponse: 6 };
/**
 * The scroll's speed limit per section (`pacing.ts`), so a fast scroll can't
 * fly past what each shows: in screen heights a second, and how far before
 * the first stop (screens; as the section comes into view) and after the
 * last it starts and ends. The drive's stops are
 * far apart, so it gets a slow limit of its own or the car speeds. Within
 * `slowWidth` screens of each stop the limit eases down to `stopSpeed`, so
 * the scroll lingers at every stop.
 */
const PACE = {
  stack: { speed: 3, stopSpeed: 1.9, before: 0.5, after: 0.3, slowWidth: 0.25 },
  // One even speed all the way down the list, no slowing at each project.
  // No limit between the last project and the drive: neither stretch reaches into it.
  projects: { speed: 1.2, stopSpeed: 1.2, before: 0.9, after: 0, slowWidth: 0 },
  // 140 road units a screen (DRIVE_UNITS_PER_SCREEN): 0.8 screens a second is about 110 units.
  drive: { speed: 0.8, stopSpeed: 0.32, before: 0, after: 0, slowWidth: 0.5 },
} as const;
/** Yaw per station: the robot turns slightly towards the text beside it. */
const STATION_YAW: Partial<Record<Station, number>> = { hero: -0.32, about: 0.32, contact: 0.3 };

interface Pose {
  position: Vector3;
  quaternion: Quaternion;
  scale: number;
}

interface AnchorBox {
  /** Centre in document coordinates. */
  x: number;
  y: number;
  height: number;
}

const newPose = (): Pose => ({ position: new Vector3(), quaternion: new Quaternion(), scale: 1 });
const copyPose = (from: Pose, to: Pose) => {
  to.position.copy(from.position);
  to.quaternion.copy(from.quaternion);
  to.scale = from.scale;
};
/** The stations whose pose is known from the page's layout alone, wherever the scene is. */
const FIXED_STATIONS: ReadonlySet<Station> = new Set(["hero", "about", "contact"]);

function required<T extends Element>(selector: string, root: ParentNode = document): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Tour: missing element ${selector}`);
  return element;
}

/**
 * Canvas font stacks built from the next/font CSS variables. Kantumruy Pro
 * and Noto Sans JP follow the Latin font so Khmer and Japanese characters
 * fall through to them.
 */
function sceneFonts(): SceneFonts {
  const style = getComputedStyle(document.documentElement);
  const stack = (...parts: string[]) =>
    parts
      .map((part) => (part.startsWith("--") ? style.getPropertyValue(part).trim() : part))
      .filter(Boolean)
      .join(", ");
  return {
    sans: stack("--site-font", "--font-khmer", "--font-ja", "sans-serif"),
    mono: stack("--font-mono", "--font-khmer", "--font-ja", "monospace"),
  };
}

type LineKey = keyof RobotLines;

/**
 * Runs the scroll-driven robot tour: owns smooth scrolling, the two pinned
 * sections (tech stack, experience), the 3D stage and the DOM overlays that
 * follow it. Everything is undone by `destroy()`.
 */
export class Tour {
  private readonly stage: Stage;
  private readonly robot: TourRobot;
  private readonly deck: HoloDeck;
  /** The experience map; null until `addTown` has built it. */
  private map: TownMap | null = null;
  /** How far the map has faded in after arriving late, 0 to 1. */
  private mapShown = 0;
  private readonly car: Car;
  /** Holds the map and the car; moved and turned so the camera keeps up with the car. */
  private readonly world = new Group();
  private readonly path: RoadPath;
  private readonly plan: DrivePlan;
  /** Time of day along the drive: morning at home, night at the last stop. */
  private readonly daylightKeys: DaylightKey[];
  private readonly light: Daylight = { ...MORNING };
  private readonly onSky: TourOptions["onSky"];
  private readonly fonts: SceneFonts;
  private readonly reducedMotion: boolean;
  private readonly coarsePointer = window.matchMedia("(pointer: coarse)");
  private copy: TourCopy;

  private readonly dom: {
    nav: HTMLElement;
    about: HTMLElement;
    stack: HTMLElement;
    stackView: HTMLElement;
    projects: HTMLElement;
    experience: HTMLElement;
    driveTrack: HTMLElement;
    contact: HTMLElement;
    anchors: Record<"hero" | "about" | "contact" | "ring" | "rail", HTMLElement>;
    projectItems: HTMLElement[];
    projectShots: HTMLElement[];
    /** Each project's text; on wide screens the robot stands under the one in front. */
    projectTexts: HTMLElement[];
    ticks: HTMLElement[];
    cards: HTMLElement[];
    /** The phones' bottom tab bar (optional); banners and the bubble stay above it. */
    tabBar: HTMLElement | null;
    bubble: HTMLElement;
    bubbleText: HTMLElement;
    space: HTMLElement;
  };

  private lenis: Lenis | null = null;
  private readonly pacer = new ScrollPacer();
  private readonly stackTrigger: ScrollTrigger;
  private readonly projectsTrigger: ScrollTrigger;
  private readonly driveTrigger: ScrollTrigger;
  private intro: gsap.core.Timeline | null = null;
  private readonly introState = {
    fly: 1,
    land: 0,
    power: 1,
    wave: 0,
    active: false,
    /** Which robot line the intro is showing; looked up live so a language switch applies. */
    line: null as LineKey | null,
  };
  private removeIntroSkip: () => void = () => undefined;

  private stations: Record<Station, number> = {
    hero: 0,
    about: 1,
    ringIn: 2,
    ringOut: 3,
    railIn: 4,
    railOut: 5,
    carIn: 6,
    carOut: 7,
    contact: 8,
  };
  private aboutEnd = 1;
  private aboutView: "before" | "inside" | "after" | null = null;
  private readonly aboutTurn: { kind: "enter" | "exit"; progress: number } = {
    kind: "enter",
    progress: 1,
  };
  private anchorBoxes: Record<"hero" | "about" | "contact", AnchorBox> = {
    hero: { x: 0, y: 0, height: 1 },
    about: { x: 0, y: 0, height: 1 },
    contact: { x: 0, y: 0, height: 1 },
  };
  private navHeight = 76;
  /** The tallest arrival banner's height, measured on each refresh. */
  private cardHeight = 0;
  /** The page's scroll this frame (Lenis's, while it runs). */
  private frameScroll = 0;

  // Smoothed state carried between frames.
  private first = true;
  /** A section link jumped the page: the scene snaps to the new place on the next frame. */
  private jumped = false;
  /** This frame snaps the scene instead of easing (the first frame, or after a jump). */
  private snapNow = true;
  /** A section link's trip in progress (scroll from and to, ticker start and length in seconds). */
  private trip: { from: number; to: number; start: number; seconds: number } | null = null;
  /** When the last trip arrived (ticker seconds). */
  private arrivedAt = Number.NEGATIVE_INFINITY;
  /** Until when (ticker seconds) the robot still glides after a trip, and how lazily. */
  private glideUntil = -1;
  private glideResponse = 11;
  /** The main canvas's opacity as last written. */
  private canvasFade = "";
  /** Which tech-stack panel is at the front (continuous), and how fast that changes. */
  private deckPos = 0;
  private deckSpeed = 0;
  /** The robot's swipe on its touch screen: how far through the stroke (1 = resting), which way, and the finger. */
  private swipePhase = 1;
  private swipeDirection = 1;
  private readonly stroke: SwipeFrame = { x: 0, touch: 0 };
  private fingerX = 0.75;
  private fingerTouch = 0;
  /** Which project the robot is at (continuous, smoothed), which side of the line it stands on, and where it looks. */
  private projectPos = 0;
  private railOffset = -1;
  /** Wide screens: the robot stands beside the text in front, at railSpot.x. */
  private railBeside = false;
  private readonly railSpot: Point = { x: 0, y: 0 };
  private railYaw = -RAIL_YAW;
  /**
   * The projects' layout in page coordinates (x on the screen), measured on
   * each refresh and whenever the list changes size: the projects don't pin,
   * so each frame works out where they are from the scroll alone instead of
   * asking the browser for a fresh layout several times a frame.
   */
  private readonly projectLayout = {
    items: [] as number[],
    ticks: [] as number[],
    texts: [] as { left: number; right: number }[],
    rail: { left: 0, width: 0, top: 0, bottom: 0 },
  };
  private readonly projectWatch: ResizeObserver;
  /** What was last written to each station's --reach and the line's --rail-end / --rail-lit. */
  private tickReach: number[] = [];
  private railVars = "";
  /** The page's scroll as the browser has it this frame (the layout's, which Lenis sets). */
  private pageScroll = 0;
  /** Whether the arrival banners are all hidden and their styles already say so. */
  private cardsIdle = false;
  private readonly cardStyle: string[] = [];
  private spaceStyle = "";
  /** When the scene last ran a frame, and until when it should run every frame (see `frame`). */
  private lastFrame = -1;
  private busyUntil = 0;
  private lastScroll = Number.NaN;
  /**
   * The tablet the robot carries by the projects, and its swipe on it each
   * time the gallery in front of it moves on: how far through the stroke
   * (1 = resting), which way, and the finger.
   */
  private readonly tablet: HandTablet;
  private railSwipePhase = 1;
  private railSwipeDirection = 1;
  private readonly railStroke: SwipeFrame = { x: 0, touch: 0 };
  private railFinger = 0.75;
  private railTouch = 0;
  /** The stroke goes up or down the tablet (moving to another project) instead of across it. */
  private railVertical = false;
  /** The finger up the tablet, -1 … 1. */
  private railRise = 0;
  /** How far the tablet's picture is still sliding in from below (> 0) or above (< 0), in screen heights. */
  private tabletRise = 0;
  /**
   * The gallery on the tablet's screen: its project, its screenshots, and
   * which one is in the middle (continuous, wrapping; it slides to `target`).
   */
  private galleryItem: Element | null = null;
  /** The project marked `data-active`, as last written. */
  private frontProject = -1;
  private galleryShots: HTMLImageElement[] = [];
  private tabletAt = 0;
  private tabletTarget = 0;
  /** The open full-size viewer's screenshot, which the robot hovers over (null while it is closed). */
  private viewer: HTMLElement | null = null;
  private readonly viewerWatch: MutationObserver;
  /** How far each card has popped up, 0..1. */
  private cardPop: number[] = [];
  /** The car's road distance (without its lead) and the camera's, both sprung. */
  private readonly carRoad: Spring = { x: 0, v: 0 };
  private readonly eyeRoad: Spring = { x: 0, v: 0 };
  /** Road speed of the car. */
  private carSpeed = 0;
  private carLead = 0;
  /** Road distance of the car, including its surge, arrival and departure. */
  private carS = 0;
  private trafficTime = 0;
  /** How parked the car is, 0 (driving) … 1, eased in time: the head turns and the wheel drops with it. */
  private readonly parkedSpring: Spring = { x: 0, v: 0 };
  private carHeading = 0;
  /** Camera distance from the front straights; further back on narrow screens. */
  private viewDistance = VIEW_DISTANCE;
  private readonly view = { pitch: 0, zoom: 1, roll: 0 };
  /** The drive camera's shot where it is on the road (`driveCamera.ts`). */
  private readonly shot = { ...STANDARD };
  /**
   * The camera's actual shot and its turn with the road, eased in time
   * towards those, like a camera operator's: a fast scroll never whips it round.
   */
  private readonly eye = {
    yaw: { x: STANDARD.yaw, v: 0 },
    tilt: { x: STANDARD.tilt, v: 0 },
    far: { x: STANDARD.far, v: 0 },
    zoom: { x: STANDARD.zoom, v: 0 },
    turn: { x: 0, v: 0 },
  } satisfies Record<string, Spring>;
  private eyeYaw = 0;
  private waveNow = 0;
  /** Whether the map is on screen (html[data-drive]). */
  private driving = false;
  /** The last part announced to the nav (`CHAPTER_EVENT`). */
  private chapter = "";
  /** Whether the robot was in its seat last frame, to bounce the car as it lands or leaves. */
  private wasSeated: boolean | null = null;
  private bubbleMessage = "";
  private bubbleWidth = 0;
  private bubbleHeight = 0;
  /** A point one robot unit right of the head on screen, to scale the bubble's offset from it. */
  private readonly rootPoint: ScreenPoint = { x: 0, y: 0, visible: false };
  private readonly robotVelocity = new Vector3();
  private readonly smoothPose = newPose();
  /** Where the robot set off on a section link's trip. */
  private readonly tripHold = newPose();
  /** Whether the robot is on the top canvas (over every element), not in the road scene. */
  private robotOnTop = false;
  /**
   * Dragging the robot: an invisible handle over it takes the pointer; the
   * drag moves it by `offset` (px) from where the tour puts it, and it flies
   * back once the page scrolls.
   */
  private readonly drag = {
    handle: document.createElement("div"),
    active: false,
    allowed: false,
    returning: false,
    pointer: -1,
    lastX: 0,
    lastY: 0,
    scroll: 0,
    offset: { x: 0, y: 0 },
  };

  // Scratch objects, reused every frame.
  private readonly poseA = newPose();
  private readonly poseB = newPose();
  private readonly target = newPose();
  private readonly v1 = new Vector3();
  private readonly v2 = new Vector3();
  private readonly q1 = new Quaternion();
  private readonly q2 = new Quaternion();
  private readonly e1 = new Euler();
  /** For ring poses: bank (screen plane), then yaw, then pitch in the robot's own frame. */
  private readonly e2 = new Euler(0, 0, 0, "ZYX");
  private readonly point: ScreenPoint = { x: 0, y: 0, visible: false };
  private readonly carPoint = newRoadPoint();
  private readonly eyePoint = newRoadPoint();

  private destroyed = false;

  constructor(options: TourOptions) {
    this.copy = options.copy;
    this.onSky = options.onSky;
    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // DOM first: fail before touching WebGL or scrolling if the page is incomplete.
    this.dom = {
      nav: required("[data-tour-nav]"),
      about: required("#about"),
      stack: required("#stack"),
      stackView: required("[data-tour-stack-view]"),
      projects: required("#projects"),
      experience: required("#experience"),
      driveTrack: required("[data-tour-drive-track]"),
      contact: required("#contact"),
      anchors: {
        hero: required('[data-tour-anchor="hero"]'),
        about: required('[data-tour-anchor="about"]'),
        contact: required('[data-tour-anchor="contact"]'),
        ring: required('[data-tour-anchor="ring"]'),
        rail: required('[data-tour-anchor="rail"]'),
      },
      projectItems: [...document.querySelectorAll<HTMLElement>("[data-tour-project]")],
      projectShots: [...document.querySelectorAll<HTMLElement>("[data-tour-shot]")],
      projectTexts: [...document.querySelectorAll<HTMLElement>("[data-tour-text]")],
      ticks: [...document.querySelectorAll<HTMLElement>("[data-tour-tick]")],
      cards: [...document.querySelectorAll<HTMLElement>("[data-tour-card]")],
      tabBar: document.querySelector<HTMLElement>("[data-tour-tabbar]"),
      bubble: options.bubble,
      bubbleText: required("[data-tour-bubble-text]", options.bubble),
      space: options.space,
    };

    const fonts = sceneFonts();
    this.fonts = fonts;

    this.stage = new Stage(options.container);
    this.robot = createRobot(options);
    this.deck = new HoloDeck(options.copy.stack, fonts, options.deckDesign ?? "drum");
    this.cardPop = this.dom.cards.map(() => 0);
    this.path = ROAD;
    const signs = STOP_DISTANCES.slice(0, this.dom.cards.length);
    // The car brakes into the bends and slows over the river, and the lead-in
    // to the first stop goes quicker (`drivePace`).
    this.plan = planDrive({
      signs,
      start: DRIVE_START,
      lookAhead: LOOK_AHEAD,
      tail: DRIVE_TAIL,
      slow: (s) => drivePace(this.path, s),
    });
    // Home and the school in the morning, the tutoring and the office in the
    // afternoon, the mentoring in the evening and the last internship at night.
    const times = [MORNING, AFTERNOON, AFTERNOON, EVENING, NIGHT];
    this.daylightKeys = signs.map((at, i) => ({ at, light: times[Math.min(i, times.length - 1)]! }));
    this.car = new Car(options.carModel);
    this.car.group.scale.setScalar(CAR_SCALE);
    if (this.robot instanceof Robot) {
      // The round fallback body needs more room beside the door.
      const seat = this.car.seat.position;
      seat.x = Math.max(0, seat.x - 0.07);
    }

    this.stage.camera.add(this.robot.root, this.deck.group);
    this.tablet = this.deck.makeTablet();
    this.robot.root.add(this.tablet.group);
    document.addEventListener(GALLERY_STEP, this.onGalleryStep);
    this.viewerWatch = new MutationObserver(this.onViewer);
    this.viewerWatch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-gallery-open", "data-modal-open"],
    });
    this.world.add(this.car.group);
    this.stage.scene.add(this.world);
    // The robot and car draw over the page and its cards.
    if (this.stage.hasTop) {
      for (const part of [this.robot.root, this.deck.touchScreen, this.car.group]) {
        part.traverse((node) => node.layers.set(TOP_LAYER));
      }
    }
    this.car.group.visible = false;

    // ScrollTrigger re-measures on every resize, and phones resize the window
    // each time a toolbar slides in or out: the page would shift under the
    // finger. `onResize` refreshes instead, only when the width or the large
    // viewport height (viewport.ts) changes.
    ScrollTrigger.config({ autoRefreshEvents: "visibilitychange,DOMContentLoaded,load" });
    const vh = viewportHeight;
    this.stackTrigger = ScrollTrigger.create({
      trigger: this.dom.stack,
      start: "top top",
      end: () => `+=${this.dom.stack.offsetHeight - this.dom.stackView.offsetHeight}`,
      invalidateOnRefresh: true,
    });
    // Not pinned: the projects scroll past the robot, which waits mid-screen
    // while the line goes by under it.
    const railAt = () => `${Math.round(vh() * RAIL_SCREEN_Y)}px`;
    this.projectsTrigger = ScrollTrigger.create({
      trigger: this.dom.anchors.rail,
      start: () => `top ${railAt()}`,
      end: () => `bottom ${railAt()}`,
      invalidateOnRefresh: true,
    });
    this.driveTrigger = ScrollTrigger.create({
      trigger: this.dom.experience,
      start: "top top",
      end: () => {
        const scrollDistance = (vh() * this.plan.span) / DRIVE_UNITS_PER_SCREEN;
        this.dom.driveTrack.style.setProperty("--drive-scroll", `${scrollDistance}px`);
        return `+=${scrollDistance}`;
      },
      // Not pinned here: the section is CSS-sticky in its track (Experience.tsx),
      // like the stack. A JS pin swaps it to fixed a frame after the browser has
      // scrolled, so on phones it jumped up and down at every touch scroll.
      invalidateOnRefresh: true,
    });
    ScrollTrigger.addEventListener("refresh", this.measure);
    window.addEventListener("resize", this.onResize);
    // Anything above that reflows (a web font arriving) changes the page's height too.
    this.projectWatch = new ResizeObserver(() => this.measureProjects());
    for (const element of [document.body, this.dom.anchors.rail, ...this.dom.projectItems])
      this.projectWatch.observe(element);
    this.setUpDrag();
  }

  /** Prepare the hidden scenes before the visitor can reach them. */
  async prepare() {
    this.redrawWhenFontsLoad();
    await this.stage.prepare(
      [this.deck.group],
      [this.robot.root, this.deck.touchScreen, this.car.group],
    );
    // Drawn once now, while the robot loads in, so their first real frames don't stall.
    this.stage.warm([this.deck.group], "main");
    this.stage.warm([this.robot.root, this.deck.touchScreen, this.car.group], "top");
    // In-page links are handled here (`onLinkClick`), not by Lenis's anchor
    // handler, and only once startup is done. Keep native scrolling for
    // visitors who prefer reduced motion.
    document.addEventListener("click", this.onLinkClick);
    if (!this.reducedMotion) {
      this.lenis = new Lenis({
        lerp: LENIS_LERP,
        // Lenis handles touch too, so the page and the scene move in the same
        // frame. The pacer holds both to the speed limit, touch softly (`pacing.ts`).
        syncTouch: true,
        virtualScroll: this.pacer.onInput,
      });
      this.pacer.attach(this.lenis);
      this.lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(this.lenisFrame);
      gsap.ticker.lagSmoothing(0);
    }
    this.onViewer();
    ScrollTrigger.refresh();
    this.intro = this.buildIntro();
    this.frame(gsap.ticker.time);
    gsap.ticker.add(this.frame);
  }

  /**
   * Builds the town map and adds it to the running tour, after the robot's
   * intro (scrolling cuts that short) so the build doesn't make it stutter.
   */
  async addTown(model: GLTF | undefined) {
    while (this.introState.active && !this.destroyed) await nextFrame();
    if (this.destroyed) return;
    const map = await TownMap.create(this.path, this.fonts, townModels(model), nextFrame);
    try {
      map.setPresence(0);
      // The map draws solid once it is fully in (`TownMap.setSolid`): compile
      // that variant too, so it doesn't stall the first drive.
      map.setSolid(true);
      await this.stage.compileMain(map.group);
      map.setSolid(false);
      await this.stage.prepare([map.group], []);
      await this.fontsLoaded();
    } catch (error) {
      map.dispose();
      throw error;
    }
    if (this.destroyed) {
      map.dispose();
      return;
    }
    map.setPlaces(this.copy.places, true, this.fonts.sans);
    this.world.add(map.group);
    this.stage.drawOnMainOnly(map.group);
    await this.warmMap(map);
    if (!this.destroyed) this.map = map;
    else map.dispose();
  }

  /**
   * Draws all of the map once, both ways, so its first real frames don't stall
   * (`Stage.warm`). A browser only finishes a shader when it is first drawn,
   * about half a second for all of them, so they go a few at a time: one mesh
   * for each material, then the rest of the map for its buffers.
   */
  private async warmMap(map: TownMap) {
    const samples = new Map<unknown, Object3D>();
    map.group.traverse((node) => {
      if (node instanceof Mesh && !samples.has(node.material)) samples.set(node.material, node);
    });
    const steps = [true, false].flatMap((solid) => [...samples.values()].map((part) => ({ solid, part })));
    steps.push(...map.group.children.map((part) => ({ solid: false, part })));

    let until = 0;
    for (const { solid, part } of steps) {
      if (performance.now() > until) {
        await nextFrame();
        if (this.destroyed) return;
        until = performance.now() + WARM_SLICE_MS;
      }
      // The frame takes the world out of the scene while it is hidden.
      this.stage.scene.add(this.world);
      map.setSolid(solid);
      this.stage.warm([map.group], "main", part);
      // Warming wipes the canvas: draw what is on screen again before it shows.
      this.stage.render(this.deck.group.visible);
    }
  }

  /** Switches the robot's lines and the panels' labels to another language. */
  setCopy(copy: TourCopy) {
    if (this.destroyed) return;
    this.copy = copy;
    this.deck.setGroups(copy.stack);
    this.map?.setPlaces(copy.places);
    // Read the locale's font and layout after React updates the document language.
    requestAnimationFrame(() => {
      if (this.destroyed) return;
      Object.assign(this.fonts, sceneFonts());
      this.redrawWhenFontsLoad();
      ScrollTrigger.refresh();
    });
  }

  /** Matches the scene's fog and lighting to the page's light or dark mode. */
  private theme: "light" | "dark" = "dark";

  setTheme(theme: "light" | "dark") {
    if (this.destroyed) return;
    this.theme = theme;
    this.stage.setBackdrop(sceneBackdrop(scenePalette(), theme));
    this.deck.setTheme(theme);
  }

  /** Recolours the scene's accent live: the robot's face and rings, the drum and the tablets, the fog. */
  setAccent(colors: Partial<Palette>) {
    if (this.destroyed) return;
    setSceneAccent(colors);
    this.robot.setAccent?.();
    this.deck.recolour();
    this.car.recolour();
    this.setTheme(this.theme);
  }

  /** Paints the tech stack again, once its logos have arrived. */
  redrawStack() {
    if (!this.destroyed) this.deck.redraw();
  }

  /** Switches how the tech-stack panels slide. */
  setDeckDesign(design: DeckDesign) {
    this.deck.setDesign(design);
  }

  destroy() {
    this.destroyed = true;
    gsap.ticker.remove(this.frame);
    gsap.ticker.remove(this.lenisFrame);
    gsap.ticker.lagSmoothing(500, 33);
    window.removeEventListener("resize", this.onResize);
    window.clearTimeout(this.resizeTimer);
    ScrollTrigger.config({ autoRefreshEvents: "visibilitychange,DOMContentLoaded,load,resize" });
    disposeViewport();
    document.removeEventListener(GALLERY_STEP, this.onGalleryStep);
    document.removeEventListener("click", this.onLinkClick);
    this.viewerWatch.disconnect();
    this.projectWatch.disconnect();
    this.stage.mountTop(null);
    this.drag.handle.remove();
    document.documentElement.removeAttribute("data-robot-drag");
    document.documentElement.removeAttribute("data-drive");
    ScrollTrigger.removeEventListener("refresh", this.measure);
    this.removeIntroSkip();
    this.intro?.kill();
    this.stackTrigger.kill();
    this.projectsTrigger.kill();
    this.driveTrigger.kill();
    this.dom.driveTrack.style.removeProperty("--drive-scroll");
    this.lenis?.destroy();

    const styled = [
      ...this.dom.cards,
      ...this.dom.projectItems,
      ...this.dom.projectShots,
      this.dom.anchors.rail,
      this.dom.bubble,
      this.dom.space,
    ];
    for (const element of styled) element.removeAttribute("style");
    for (const element of this.dom.projectItems) {
      element.removeAttribute("data-active");
    }
    for (const tick of this.dom.ticks) tick.removeAttribute("data-done");

    // Off the robot first, so disposing the robot leaves the deck's shared geometry alone.
    this.tablet.group.removeFromParent();
    this.tablet.dispose();
    this.robot.dispose();
    this.deck.dispose();
    this.map?.dispose();
    this.car.dispose();
    this.stage.dispose();
  }

  // ── Setup ────────────────────────────────────────────────

  private readonly lenisFrame = (time: number) => {
    this.lenis?.raf(time * 1000);
    this.pacer.update();
  };

  /**
   * An in-page link (the section rail, the tab bar, the hero's buttons): the
   * page speeds to the section (`TRIP`) and the scene ignores what it passes.
   * The 3D background holds still and fades out, the robot surfs straight
   * over to its place there, and on arrival the background snaps to the
   * section (the drum, the projects, the car and camera) and fades back in.
   * A plain smooth scroll ran the scene through every trick on the way. A
   * sticky section (the drive's) is measured where its track starts, not
   * where it sticks.
   */
  private readonly onLinkClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="#"]');
    const id = link?.hash.slice(1);
    const target = id ? document.getElementById(decodeURIComponent(id)) : null;
    if (!target || this.lenis?.isStopped) return;
    event.preventDefault();
    // A sticky section's box is where it sticks: its track starts where it does.
    const start = getComputedStyle(target).position === "sticky" ? (target.parentElement ?? target) : target;
    const top = Math.max(0, start.getBoundingClientRect().top + window.scrollY);
    this.pacer.release();
    const from = this.trip ? this.trip.from : (this.lenis?.animatedScroll ?? window.scrollY);
    const screens = Math.abs(top - window.scrollY) / window.innerHeight;
    if (this.lenis && screens > 0.05) {
      const seconds = Math.min(TRIP.base + TRIP.perRootScreen * Math.sqrt(screens), TRIP.max);
      if (!this.trip) copyPose(this.smoothPose, this.tripHold);
      this.trip = { from, to: top, start: gsap.ticker.time, seconds };
      this.glideResponse = 3.5 / seconds;
      this.lenis.scrollTo(top, {
        duration: seconds,
        easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
        lock: true,
        force: true,
        onComplete: this.endTrip,
      });
    } else {
      if (this.lenis) this.lenis.scrollTo(top, { immediate: true });
      else window.scrollTo({ top, behavior: "instant" });
      this.jumped = true;
    }
    // From the keyboard, move focus there as the browser would.
    if (event.detail === 0) {
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
  };

  /** The trip has arrived: the background snaps to the section and fades back in. */
  private readonly endTrip = () => {
    if (!this.trip) return;
    this.trip = null;
    this.jumped = true;
    this.arrivedAt = gsap.ticker.time;
    this.glideUntil = this.arrivedAt + TRIP.settle;
    this.glideResponse = TRIP.settleResponse;
  };

  private resizeTimer = 0;

  private readonly onResize = () => {
    const { width, height } = this.stage;
    // A toolbar sliding changes neither: nothing to do.
    if (window.innerWidth === width && Math.abs(viewportHeight() - height) < 1) return;
    this.stage.resize();
    this.measureBubble();
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => {
      if (!this.destroyed) ScrollTrigger.refresh();
    }, 200);
  };

  /** The invisible handle over the robot that lets you pick it up and move it. */
  private setUpDrag() {
    const drag = this.drag;
    const handle = drag.handle;
    handle.setAttribute("aria-hidden", "true");
    handle.dataset.tourRobotHandle = "";
    Object.assign(handle.style, {
      position: "fixed",
      left: "0",
      top: "0",
      zIndex: "var(--z-robot)",
      borderRadius: "40%",
      cursor: "grab",
      touchAction: "none",
      display: "none",
    });
    document.body.appendChild(handle);

    const end = (event: PointerEvent) => {
      if (!drag.active || event.pointerId !== drag.pointer) return;
      drag.active = false;
      drag.scroll = window.scrollY;
      handle.style.cursor = "grab";
      document.documentElement.removeAttribute("data-robot-drag");
    document.documentElement.removeAttribute("data-drive");
    };
    handle.addEventListener("pointerdown", (event) => {
      if (!drag.allowed || drag.active) return;
      event.preventDefault();
      handle.setPointerCapture(event.pointerId);
      drag.active = true;
      drag.returning = false;
      drag.pointer = event.pointerId;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      handle.style.cursor = "grabbing";
      document.documentElement.setAttribute("data-robot-drag", "");
    });
    handle.addEventListener("pointermove", (event) => {
      if (!drag.active || event.pointerId !== drag.pointer) return;
      drag.offset.x += event.clientX - drag.lastX;
      drag.offset.y += event.clientY - drag.lastY;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
    });
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }

  /** Lets go of a dragged robot once the page scrolls (or dragging stops being allowed): it flies back. */
  private updateDrag(dt: number) {
    const drag = this.drag;
    drag.allowed = this.robotOnTop && !this.introState.active;
    const moved = drag.offset.x !== 0 || drag.offset.y !== 0;
    if (!drag.active && moved && (!drag.allowed || Math.abs(window.scrollY - drag.scroll) > 2))
      drag.returning = true;
    if (drag.returning) {
      drag.offset.x = damp(drag.offset.x, 0, 6, dt);
      drag.offset.y = damp(drag.offset.y, 0, 6, dt);
      if (Math.hypot(drag.offset.x, drag.offset.y) < 0.5) {
        drag.offset.x = 0;
        drag.offset.y = 0;
        drag.returning = false;
      }
    }
  }

  /** Keeps the drag handle over the robot's body. */
  private placeDragHandle() {
    const drag = this.drag;
    const style = drag.handle.style;
    if (!drag.allowed) {
      style.display = "none";
      return;
    }
    const root = this.robot.root;
    const centre = this.v1.copy(root.position);
    centre.y += ROBOT_CENTER_Y * root.scale.x;
    this.stage.cameraToScreen(centre, this.point);
    if (!this.point.visible) {
      style.display = "none";
      return;
    }
    // Whole pixels: its size changes the layout, so not on every frame of a scale tween.
    const height = Math.round((root.scale.x * ROBOT_HEIGHT * 0.8) / this.stage.unitsPerPixel(-centre.z));
    const width = Math.round(height * 0.55);
    style.display = "block";
    style.width = `${width}px`;
    style.height = `${height}px`;
    style.transform = `translate3d(${(this.point.x - width / 2).toFixed(1)}px, ${(this.point.y - height / 2).toFixed(1)}px, 0)`;
  }

  /**
   * Whether the robot is flying over the page (draggable, free to visit the
   * viewer) rather than riding in the car.
   */
  private setRobotOnTop(onTop: boolean) {
    this.robotOnTop = onTop;
  }

  /** Re-reads layout after ScrollTrigger has (re)computed the pins. */
  private readonly measure = () => {
    const scroll = window.scrollY;
    const docTop = (element: Element) => element.getBoundingClientRect().top + scroll;
    const box = (element: HTMLElement): AnchorBox => {
      const rect = element.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + scroll + rect.height / 2,
        height: rect.height,
      };
    };

    const maxScroll = ScrollTrigger.maxScroll(window);
    const about = this.dom.about.getBoundingClientRect();
    this.aboutEnd = about.bottom + scroll;
    this.stations = {
      hero: 0,
      about: about.top + scroll,
      ringIn: this.stackTrigger.start,
      ringOut: this.stackTrigger.end,
      railIn: this.projectsTrigger.start,
      railOut: this.projectsTrigger.end,
      carIn: this.driveTrigger.start,
      carOut: this.driveTrigger.end,
      contact: Math.min(docTop(this.dom.contact), maxScroll),
    };
    this.anchorBoxes = {
      hero: box(this.dom.anchors.hero),
      about: box(this.dom.anchors.about),
      contact: box(this.dom.anchors.contact),
    };
    this.navHeight = this.dom.nav.offsetHeight;
    // The tallest arrival banner, at its size on this screen (hidden ones keep their layout).
    this.cardHeight = Math.max(0, ...this.dom.cards.map((card) => card.offsetHeight));
    this.viewDistance = VIEW_DISTANCE * clamp(1.1 / this.stage.aspect, 1, 1.7);
    this.measureProjects();
  };

  /** Reads the projects' layout (`projectLayout`) in page coordinates. */
  private measureProjects() {
    const scroll = window.scrollY;
    const middle = (element: Element) => {
      const rect = element.getBoundingClientRect();
      return rect.top + scroll + rect.height / 2;
    };
    const layout = this.projectLayout;
    layout.items = this.dom.projectItems.map(middle);
    layout.ticks = this.dom.ticks.map(middle);
    layout.texts = this.dom.projectTexts.map((text) => {
      const rect = text.getBoundingClientRect();
      return { left: rect.left, right: rect.right };
    });
    const rail = this.dom.anchors.rail.getBoundingClientRect();
    layout.rail = { left: rail.left, width: rail.width, top: rail.top + scroll, bottom: rail.bottom + scroll };
    // Written afresh on the next frame.
    this.tickReach = [];
    this.railVars = "";
    this.pacer.setZones(this.paceZones());
  }

  /**
   * The scroll's stops for the pacer, where visitors should not rush past:
   * each tech-stack group at the front, each project's station mid-screen,
   * and the drive's start, each experience stop and the contact section.
   */
  private paceZones(): PaceZone[] {
    const s = this.stations;
    const vh = this.stage.height;
    const span = (start: number, end: number, shares: number[]) => shares.map((t) => start + (end - start) * t);
    const count = this.deck.count;
    const stack = span(s.ringIn, s.ringOut, Array.from({ length: count }, (_, i) => (count > 1 ? i / (count - 1) : 0)));
    const projects = this.projectLayout.ticks.map((tick) => tick - vh * RAIL_SCREEN_Y);
    const drive = [
      ...span(s.carIn, s.carOut, [0, ...this.plan.stops.map((_, i) => progressAtStop(this.plan, i))]),
      s.contact,
    ];
    const zones: PaceZone[] = [];
    for (const [stops, pace, pinned] of [
      [stack, PACE.stack, { from: s.ringIn, to: s.ringOut }],
      [projects, PACE.projects, null],
      [drive, PACE.drive, { from: s.carIn, to: s.carOut }],
    ] as const) {
      const clean = stops.map(Math.round).filter((stop, i, all) => i === 0 || stop > all[i - 1]! + 1);
      if (clean.length < 2) continue;
      // The limit starts as the section comes into view, never inside the zone before.
      const from = Math.max(clean[0]! - pace.before * vh, zones.at(-1)?.to ?? 0);
      const to = clean.at(-1)! + pace.after * vh;
      zones.push({
        stops: clean,
        from,
        to,
        lead: leadForSpeed(pace.speed, vh, LENIS_LERP),
        slowWidth: pace.slowWidth * vh,
        stopLead: leadForSpeed(pace.stopSpeed, vh, LENIS_LERP),
        pinned,
      });
    }
    return zones;
  }

  /** Fly in, land, shut down, power back on (the face appears), then wave hello. */
  private buildIntro() {
    const state = this.introState;
    const screen = this.robot.screen;
    const startAtTop = window.scrollY < window.innerHeight * 0.3;

    if (this.reducedMotion || !startAtTop) {
      screen.setMode("face");
      return gsap.timeline();
    }

    state.fly = 0;
    state.active = true;
    screen.setMode("off");
    // Kept short: the face is up about 3 s after the robot appears.
    const timeline = gsap.timeline({ delay: 0.15 });
    timeline
      .to(state, { fly: 1, duration: 1.2, ease: "power3.out" })
      .to(state, { land: 1, duration: 0.35, ease: "power1.inOut" }, ">-0.12")
      .to(state, { power: 0, duration: 0.25, ease: "power2.in" })
      .add(() => screen.kick(0.4))
      .to(state, { power: 1, duration: 0.4, ease: "steps(5)" }, "+=0.15")
      .add(() => screen.setMode("face"), "<0.1")
      .add(() => {
        state.line = "greeting";
      }, "+=1.5")
      .to(state, { wave: 1, duration: 0.3 }, "<")
      .add(() => {
        state.line = "tour";
      }, "+=1.6")
      .to(state, { wave: 0, duration: 0.4 }, "+=0.5")
      .to({}, { duration: 1.5 });

    // Scrolling during the intro fast-forwards it.
    const skip = () => {
      if (window.scrollY > 40) {
        timeline.timeScale(6);
        this.removeIntroSkip();
      }
    };
    window.addEventListener("scroll", skip, { passive: true });
    this.removeIntroSkip = () => window.removeEventListener("scroll", skip);
    timeline.eventCallback("onComplete", () => {
      this.removeIntroSkip();
      state.active = false;
      state.line = null;
    });
    return timeline;
  }

  /** Repaints canvas text once the web fonts (including Khmer glyphs) are in. */
  private redrawWhenFontsLoad() {
    void this.fontsLoaded().then(() => {
      if (this.destroyed) return;
      this.deck.redraw();
      this.map?.setPlaces(this.copy.places, true, this.fonts.sans);
    });
  }

  /** The web fonts the scene's lettering is drawn in are in, or can't be loaded. */
  private async fontsLoaded() {
    const { places } = this.copy;
    const sample = [...this.copy.stack.map((group) => group.title), places.home, places.city, ...Object.values(ROAD_PLACES).map((place) => place.khmer)].join(" ");
    await Promise.all([
      document.fonts.load(`700 40px ${this.fonts.sans}`, sample),
      document.fonts.load(`500 30px ${this.fonts.mono}`),
    ]).catch(() => undefined);
  }

  // ── Per frame ────────────────────────────────────────────

  private readonly frame = (time: number) => {
    if (this.destroyed) return;
    const scroll = this.lenis ? this.lenis.scroll : window.scrollY;
    // At most 60 frames a second (phones with 120 Hz screens would draw twice
    // as many), and 30 once the page has been still for a moment: the robot
    // only idles then, and a phone that draws flat out heats up and slows down.
    const moving =
      scroll !== this.lastScroll ||
      this.drag.active ||
      this.drag.returning ||
      this.introState.active ||
      this.trip !== null ||
      time < this.glideUntil + TRIP.fadeIn ||
      this.viewer !== null ||
      Math.abs(this.carRoad.v) > 0.05 ||
      // The drive camera still easing to its shot.
      Math.abs(this.eye.turn.v) + Math.abs(this.eye.yaw.v) + Math.abs(this.eye.tilt.v) > 0.004 ||
      Math.abs(this.eye.far.v) + Math.abs(this.eye.zoom.v) > 0.004;
    this.lastScroll = scroll;
    if (moving) this.busyUntil = time + BUSY_SECONDS;
    const since = this.lastFrame < 0 ? 0 : time - this.lastFrame;
    if (this.lastFrame >= 0 && since < (time < this.busyUntil ? BUSY_INTERVAL : IDLE_INTERVAL)) {
      // The scene skips this one, but the page has scrolled: keep the
      // projects' line with it (the same sections as below).
      const s = this.stations;
      const driving = scroll > s.carIn && scroll < s.carOut && !this.viewer;
      if (!this.trip && !driving && window.scrollY !== this.pageScroll) {
        this.pageScroll = window.scrollY;
        this.updateRail(this.pageScroll);
      }
      return;
    }
    this.lastFrame = time;
    // A trip that never reported its end (interrupted) ends here.
    if (this.trip && time > this.trip.start + this.trip.seconds + 0.3) this.endTrip();
    const trip = this.trip;
    this.snapNow = this.first || this.jumped;
    this.jumped = false;
    const dt = Math.min(since, 1 / 20);
    // On a trip the scene holds where it set off from; only the robot moves on.
    const at = trip ? trip.from : scroll;
    this.frameScroll = at;
    this.pageScroll = window.scrollY;
    const vh = this.stage.height;
    const s = this.stations;

    // How far into the road "space" we are (0 outside, 1 while driving).
    // The map fades in slowly, over the open sky below the projects (Projects.module.css).
    const enter = progressBetween(s.carIn - 1.6 * vh, s.carIn, at);
    const leave = 1 - progressBetween(s.carOut, s.carOut + vh, at);
    const presence = Math.min(enter, leave);
    const leaving = at > s.carOut;

    // The background fades out on a trip and back in after (with no top
    // canvas the robot is on the main one, so it stays).
    const tripShare = trip ? clamp((time - trip.start) / trip.seconds, 0, 1) : 1;
    const fade = !this.stage.hasTop
      ? 1
      : trip
        ? 1 - smoothstep(0, TRIP.fadeOut, tripShare)
        : smoothstep(0, TRIP.fadeIn, time - this.arrivedAt);
    const canvasFade = fade > 0.999 ? "" : fade.toFixed(3);
    if (canvasFade !== this.canvasFade) {
      this.canvasFade = canvasFade;
      this.stage.canvas.style.opacity = canvasFade;
    }

    // Flying over the page, except near the road, where it rides in the car.
    this.setRobotOnTop(this.stage.hasTop && (presence < 0.02 || this.viewer !== null || trip !== null));
    this.updateDrag(dt);
    if (!trip) this.updateDrive(dt, time, presence, leaving);
    // The car draws on the top canvas with the robot, so the fade misses it:
    // it goes with the map instead of floating over the page.
    if (fade < 0.5) this.car.group.visible = false;
    this.updateCamera(presence, fade);
    // Once the camera is in place: only what it sees is moved and drawn.
    if (!trip && this.map) {
      this.map.cull(this.stage.camera);
      this.map.update(time, this.eyeRoad.x, !this.reducedMotion, this.trafficTime);
    }
    if (trip) {
      // Held still while the page speeds past.
    } else if (scroll > s.carIn && scroll < s.carOut && !this.viewer) {
      // The hologram and project rail are off-screen during the drive.
      // Skip their per-frame DOM measurements, including on a direct jump here.
      this.deck.group.visible = false;
    } else {
      this.updateDeck(dt, time);
      this.updateProjects(dt);
    }
    // On a trip the robot heads for where it stands at the section.
    const segment = locate(
      STATIONS.map((id) => s[id]),
      trip ? trip.to : scroll,
    );
    const center = at + vh / 2;
    const aboutView = center < s.about ? "before" : center < this.aboutEnd ? "inside" : "after";
    const entering = this.aboutView === "before" && aboutView === "inside";
    const exiting = this.aboutView === "inside" && aboutView === "before";
    const turn = this.aboutTurn;
    if (!this.reducedMotion && turn.progress === 1 && (entering || exiting)) {
      turn.kind = entering ? "enter" : "exit";
      turn.progress = 0;
    } else if (turn.progress < 1) {
      // If scrolling reverses mid-turn, unwind it and change faces at the same angle.
      const towardsAbout = aboutView !== "before";
      const forward = towardsAbout === (turn.kind === "enter");
      const progress = turn.progress + (forward ? dt : -dt) / ABOUT_TURN_SECONDS;
      turn.progress = !forward && progress <= 0 ? 1 : Math.min(1, progress);
    }
    this.aboutView = aboutView;
    // Hold the old face until the monitor points away halfway through either turn.
    const portrait =
      turn.progress < 1 && aboutView !== "after"
        ? turn.progress >= 0.5 === (turn.kind === "enter")
        : aboutView === "inside";
    this.robot.screen.setAboutPortrait(portrait);
    this.updateRobot(dt, time, segment.index, segment.t, trip ? tripShare : null);

    // The map and the car are nearly all of the scene's nodes (about 2,900 of
    // 3,000): away from the road, with both hidden, they leave the scene, so
    // its matrices aren't worked out every frame for nothing. (A world
    // position asked of them, like the seat's, is still worked out on demand.)
    const mapVisible = this.map?.group.visible ?? false;
    const worldShown = mapVisible || this.car.group.visible;
    if (worldShown !== (this.world.parent !== null)) {
      if (worldShown) this.stage.scene.add(this.world);
      else this.world.removeFromParent();
    }
    this.stage.scene.updateMatrixWorld();
    // The cards and the bubble may read layout: before the handle's size changes it.
    this.updateCards(presence, dt);
    this.updateBubble(segment.index, segment.t);
    this.placeDragHandle();
    this.stage.render(mapVisible || this.deck.group.visible);
  };

  private updateCamera(presence: number, fade: number) {
    const k = smoothstep(0, 1, presence);
    const camera = this.stage.camera;
    camera.position.y = CAMERA_LIFT * k;
    camera.rotation.x = this.view.pitch * k;
    camera.rotation.z = this.view.roll * k;
    camera.updateMatrixWorld();
    this.stage.setZoom(lerp(1, this.view.zoom, presence));

    // The bright map runs under the nav and the section title: CSS backs them while it shows.
    const driving = presence > 0.35;
    if (driving !== this.driving) {
      this.driving = driving;
      document.documentElement.toggleAttribute("data-drive", driving);
    }

    const opacity = (presence * fade).toFixed(3);
    const visibility = presence * fade > 0.001 ? "visible" : "hidden";
    if (`${opacity} ${visibility}` !== this.spaceStyle) {
      this.spaceStyle = `${opacity} ${visibility}`;
      const space = this.dom.space.style;
      space.opacity = opacity;
      space.visibility = visibility;
    }
  }

  /** The tech-stack hologram panels glide right to left with the scroll, without stopping. */
  /** Tells the nav which part of a pinned section is showing, when it changes. */
  private announce(section: ChapterDetail["section"], index: number) {
    const key = `${section}:${index}`;
    if (key === this.chapter) return;
    this.chapter = key;
    window.dispatchEvent(new CustomEvent<ChapterDetail>(CHAPTER_EVENT, { detail: { section, index } }));
  }

  private updateDeck(dt: number, time: number) {
    const target = deckPosition(this.stackTrigger.progress, this.deck.count);
    if (this.stackTrigger.isActive) this.announce("stack", clamp(Math.round(target), 0, this.deck.count - 1));
    const previous = this.deckPos;
    this.deckPos = this.snapNow ? target : damp(this.deckPos, target, 6, dt);
    this.deckSpeed = this.snapNow ? 0 : damp(this.deckSpeed, dt > 0 ? (this.deckPos - previous) / dt : 0, 8, dt);

    // While the drum turns, the robot swipes its touch screen like a tablet:
    // stroke after stroke the way the drum is going, finishing the stroke it
    // is on when the scrolling stops, then resting with the finger raised.
    const turning = !this.reducedMotion && Math.abs(this.deckSpeed) > 0.12;
    if (turning && this.swipePhase >= 1) {
      this.swipePhase = 0;
      this.swipeDirection = Math.sign(this.deckSpeed);
    }
    this.swipePhase = Math.min(1, this.swipePhase + dt / SWIPE_TIME);
    const stroke = swipeStroke(this.swipePhase, this.swipeDirection, this.stroke);
    this.fingerX = damp(this.fingerX, stroke.x, 14, dt);
    this.fingerTouch = damp(this.fingerTouch, stroke.touch, 20, dt);

    this.deck.update(this.deckPos, this.deckSpeed, time, this.fingerTouch);

    // Glue the deck to its placeholder in the stack section.
    const rect = this.dom.anchors.ring.getBoundingClientRect();
    const group = this.deck.group;
    group.visible = rect.bottom > -80 && rect.top < this.stage.height + 80;
    this.stage.screenToCamera(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      RING_DISTANCE,
      group.position,
    );
    this.deck.setCompact(this.stage.aspect < 1.1);
    const fit = this.deck.fitSize();
    const unitsPerPx = this.stage.unitsPerPixel(RING_DISTANCE);
    const byWidth = (rect.width * unitsPerPx) / fit.width;
    const byHeight = (rect.height * unitsPerPx) / fit.height;
    group.scale.setScalar(Math.max(0.2, Math.min(byWidth, byHeight)));
    group.updateMatrix();
  }

  /**
   * The projects' line, lit down to where the robot waits. A station lights
   * once the lit part reaches it; --reach (how far past it the lit part runs)
   * lets the CSS light the line's green stretch round it down to the same
   * point. It runs on every tick, also the ones `frame` skips: the page
   * scrolls on every screen refresh, so the lit end has to keep up with it or
   * it shakes. Cheap: no layout reads, and styles are only written when they change.
   */
  private updateRail(scroll: number) {
    const layout = this.projectLayout;
    const railTop = layout.rail.top - scroll;
    const railBottom = layout.rail.bottom - scroll;
    const robotY = this.stage.height * RAIL_SCREEN_Y;
    const lastTick = layout.ticks.at(-1);
    const tail = this.stage.height * RAIL_TAIL;
    const endY = lastTick !== undefined ? Math.min(lastTick - scroll + tail, railBottom) : railBottom;
    const litY = Math.min(robotY, endY);
    this.dom.ticks.forEach((tick, i) => {
      const reach = clamp(Math.round(litY - ((layout.ticks[i] ?? 0) - scroll)), -400, 400);
      if (this.tickReach[i] === reach) return;
      this.tickReach[i] = reach;
      tick.toggleAttribute("data-done", reach > 0);
      tick.style.setProperty("--reach", `${reach}px`);
    });
    const railEnd = Math.round(Math.max(0, endY - railTop));
    const railLit = Math.round(Math.max(0, litY - railTop));
    const railVars = `${railEnd} ${railLit}`;
    if (railVars !== this.railVars) {
      this.railVars = railVars;
      const style = this.dom.anchors.rail.style;
      style.setProperty("--rail-end", `${railEnd}px`);
      style.setProperty("--rail-lit", `${railLit}px`);
    }
  }

  /**
   * The projects scroll past the robot, which waits mid-screen: on wide
   * screens in the gap between the line and the text of the project in
   * front, on narrow ones on the line. Which project it is at comes from where
   * their middles are on screen; it crosses over to each next project with
   * its tablet, and swipes it whenever that project's gallery moves on.
   */
  private updateProjects(dt: number) {
    const items = this.dom.projectItems;
    const layout = this.projectLayout;
    const scroll = this.pageScroll;
    const robotY = this.stage.height * RAIL_SCREEN_Y;
    const centres = layout.items.map((y) => y - scroll);
    if (centres.length !== items.length) return;
    const target = listPosition(centres, robotY);
    this.projectPos = this.snapNow ? target : damp(this.projectPos, target, RAIL_RESPONSE, dt);
    const pos = this.projectPos;
    const side = railSide(pos);

    const front = clamp(Math.round(pos), 0, items.length - 1);
    // Written only when the project in front changes (a write a frame restyles the list).
    if (front !== this.frontProject) {
      this.frontProject = front;
      items.forEach((item, i) => item.toggleAttribute("data-active", i === front));
    }
    this.updateRail(scroll);
    const rail = { left: layout.rail.left, width: layout.rail.width };

    // On narrow screens the line runs down the left edge with everything to
    // its right: the robot stays on the line, turned to the right.
    const atEdge = rail.left + rail.width / 2 < this.stage.width * 0.3;
    this.railOffset = atEdge ? 0 : side;
    this.railYaw = atEdge ? RAIL_YAW * 0.7 : side * RAIL_YAW;
    // Wide screens: it waits mid-screen in the gap between the line and the
    // text of the project in front, half turned to the screenshot across the
    // line, and crosses to the other side between projects.
    this.railBeside = !atEdge && this.dom.projectTexts.length === items.length;
    if (this.railBeside) {
      const line = rail.left + rail.width / 2;
      const spots = layout.texts.map((rect) => {
        const inner = rect.left > line ? rect.left : rect.right;
        return { x: lerp(inner, line, RAIL_GAP), y: 0 };
      });
      spotAt(spots, pos, this.railSpot);
      this.railYaw = side * RAIL_YAW * 0.5;
    }

    // The swipe on its tablet: across it when the gallery moves on (see
    // onGalleryStep), up or down it when the page moves to another project.
    this.railSwipePhase = Math.min(1, this.railSwipePhase + dt / SWIPE_TIME);
    const stroke = swipeStroke(this.railSwipePhase, this.railSwipeDirection, this.railStroke);
    // Up: direction 1 strokes x from +REACH to -REACH, so the finger goes near edge to far edge as -x.
    this.railFinger = damp(this.railFinger, this.railVertical ? 0 : stroke.x, 14, dt);
    this.railRise = damp(this.railRise, this.railVertical ? -stroke.x : 0, 14, dt);
    this.railTouch = damp(this.railTouch, stroke.touch, 20, dt);
    this.tabletRise = damp(this.tabletRise, 0, TABLET_SLIDE, dt);

    // The tablet shows the gallery of the project in front (or of the open viewer).
    const item = this.viewer?.closest("[data-tour-project]") ?? items[front] ?? null;
    if (item !== this.galleryItem) {
      const from = this.galleryItem ? items.indexOf(this.galleryItem as HTMLElement) : -1;
      const to = item ? items.indexOf(item as HTMLElement) : -1;
      if (from >= 0 && to >= 0 && from !== to && !this.reducedMotion) {
        // Next project: swipe up, the new gallery rising in from below; previous: down.
        const up = to > from ? 1 : -1;
        this.railVertical = true;
        this.railSwipeDirection = up;
        this.railSwipePhase = 0;
        this.tabletRise = up;
      }
      this.galleryItem = item;
      const strip = [
        ...(item?.querySelectorAll<HTMLImageElement>("[data-tour-gallery] img") ?? []),
      ];
      // The strip has a copy of the last screenshot first and of the first last.
      this.galleryShots = strip.length > 1 ? strip.slice(1, -1) : strip;
      const showing = this.galleryShots.findIndex(
        (shot) => shot.getAttribute("aria-hidden") === "false",
      );
      this.tabletTarget = Math.max(0, showing);
      this.tabletAt = this.tabletTarget;
    }
    const count = this.galleryShots.length;
    if (count > 0) {
      const slide =
        loopOffset(this.tabletTarget - this.tabletAt, count) * (1 - Math.exp(-TABLET_SLIDE * dt));
      this.tabletAt = (((this.tabletAt + slide) % count) + count) % count;
    }
  }

  /**
   * A gallery moved on: if it is the one the robot is at (or the open
   * viewer's), the robot swipes its tablet the same way, as if it did it.
   */
  private readonly onGalleryStep = (event: Event) => {
    const item =
      event.target instanceof Element ? event.target.closest("[data-tour-project]") : null;
    if (!item || item !== this.galleryItem) return;
    const { step = 1, index } =
      (event as CustomEvent<{ step?: number; index?: number }>).detail ?? {};
    if (typeof index === "number") this.tabletTarget = index;
    // The tablet slides and the robot swipes: full frame rate meanwhile.
    this.busyUntil = gsap.ticker.time + BUSY_SECONDS;
    if (this.reducedMotion) return;
    // Direction 1 drags right to left, bringing the next screenshot in from the right.
    this.railVertical = false;
    this.railSwipeDirection = step < 0 ? -1 : 1;
    this.railSwipePhase = 0;
  };

  /**
   * The full-size viewer opened or closed. It is a modal dialog, which the
   * browser draws above the whole page, so the top canvas moves into it and
   * the robot hovers over the screenshot; on closing it goes back. The site's
   * other pop-ups (CV, quick message) only stop the scroll.
   */
  private readonly onViewer = () => {
    const root = document.documentElement;
    const open = root.hasAttribute("data-gallery-open");
    const dialog = open ? document.querySelector<HTMLDialogElement>("dialog[open]") : null;
    this.viewer = dialog?.querySelector<HTMLElement>("[data-tour-viewer]") ?? null;
    this.stage.mountTop(this.viewer ? dialog : null);
    // The page behind the viewer doesn't scroll (CSS stops the native scroll, this the smooth one).
    if (open || root.hasAttribute("data-modal-open")) this.lenis?.stop();
    else this.lenis?.start();
  };

  /** Hovering by the top right corner of the open viewer's screenshot, turned towards it, bobbing gently. */
  private viewerPose(viewer: HTMLElement, time: number, out: Pose) {
    const rect = viewer.getBoundingClientRect();
    out.scale = clamp(
      (rect.height * VIEWER_ROBOT.height * this.stage.unitsPerPixel(ROBOT_DISTANCE)) / ROBOT_HEIGHT,
      0.2,
      1.3,
    );
    const x = rect.right - rect.width * VIEWER_ROBOT.right;
    const y = rect.top + rect.height * VIEWER_ROBOT.top;
    this.stage.screenToCamera(x, y, ROBOT_DISTANCE, out.position);
    out.position.y -= ROBOT_CENTER_Y * out.scale;
    if (!this.reducedMotion) out.position.y += Math.sin(time * 2.2) * 0.05 * out.scale;
    out.quaternion.setFromEuler(this.e1.set(0, VIEWER_ROBOT.yaw, 0));
  }

  /**
   * Where the robot stands by the projects line, in camera space: at the
   * middle of the screen (or the line's end, before and after it), on wide
   * screens beside the text in front (railSpot.x), on narrow ones on the line.
   */
  private railPose(out: Pose) {
    const box = this.projectLayout.rail;
    const rect = {
      left: box.left,
      width: box.width,
      top: box.top - this.pageScroll,
      bottom: box.bottom - this.pageScroll,
    };
    out.scale = clamp(
      (rect.width * RAIL_ROBOT_HEIGHT * this.stage.unitsPerPixel(ROBOT_DISTANCE)) / ROBOT_HEIGHT,
      0.25,
      1.3,
    );
    const y = clamp(this.stage.height * RAIL_SCREEN_Y, rect.top, rect.bottom);
    const x = this.railBeside
      ? this.railSpot.x
      : rect.left + rect.width / 2 + this.railOffset * RAIL_SIDE * rect.width;
    this.stage.screenToCamera(x, y, ROBOT_DISTANCE, out.position);
    out.position.y -= ROBOT_CENTER_Y * out.scale;
    out.quaternion.setFromEuler(this.e1.set(0, this.railYaw, 0));
  }

  /**
   * Scroll sets where the car should be; the car gets there like a car: it
   * pulls away and brakes smoothly (a critically damped spring), and the
   * camera follows it the same way, a little behind when it speeds up.
   */
  private updateDrive(dt: number, time: number, presence: number, leaving: boolean) {
    const distance = distanceAt(this.plan, this.driveTrigger.progress);
    // It waits at home for the robot and, once you scroll past, drives off out of town.
    const departing = leaving ? (1 - presence) ** 2 * 48 : 0;
    const carTarget = distance + departing;
    // Out of sight, the car and the camera are simply where they should be:
    // easing there unseen after a jump kept the whole scene busy for seconds.
    const snap = this.snapNow || presence <= 0.001;
    if (snap) {
      this.carRoad.x = carTarget;
      this.carRoad.v = 0;
      this.eyeRoad.x = distance;
      this.eyeRoad.v = 0;
    }
    springTo(this.carRoad, carTarget, DRIVE_RESPONSE, dt);
    springTo(this.eyeRoad, distance, DRIVE_RESPONSE, dt);
    this.carSpeed = this.carRoad.v;

    // At speed the car pulls a little ahead of the camera, then it catches up.
    this.carLead = damp(this.carLead, clamp(this.eyeRoad.v * 0.12, 0, 3), 3, dt);
    this.carS = this.carRoad.x + this.carLead;
    const car = sampleDrive(this.path, this.carS, this.carPoint);
    // Up and over the bridge: lifted to the road and tilted with it.
    this.car.group.position.set(car.x, roadHeight(this.carS), car.z);
    onRoadSurface(car.heading, this.carS, this.car.group.quaternion);
    const turn = dt > 0 ? (car.heading - this.carHeading) / dt : 0;
    this.carHeading = car.heading;
    this.car.group.visible = presence > 0.001;
    this.car.update(dt, this.carSpeed, time, turn);
    this.followCar(this.eyeRoad.x, dt, snap);

    this.trafficTime = advanceTraffic(this.trafficTime, this.car.group.visible ? dt : 0, this.carS);
    // Built while the visitor was already on the road, the map fades in.
    this.mapShown = !this.map ? 0 : presence <= 0.001 ? 1 : approach(this.mapShown, 1, dt / MAP_FADE_SECONDS);
    this.map?.setPresence(presence * this.mapShown);

    // The day goes by along the drive; the page's own light comes back as it leaves.
    daylightAt(this.daylightKeys, this.carS, this.light);
    this.stage.setDaylight(this.light, presence);
    this.onSky?.(this.light.fog, presence);
    this.map?.setNight(this.light.night);
    this.car.setNight(this.light.night, presence);
  }

  /**
   * Moves and turns the map under the camera so the car stays a little below
   * the middle of the frame wherever it drives. The angle changes along the
   * road (`driveCamera.ts`): the map turns with the road, so the road keeps
   * running left to right, plus each stretch's own swing, tilt, distance and
   * lens. All of it eases in time as well (`eye`), so however fast the page
   * scrolls the camera sweeps round like a camera car's, banking a little
   * into the turns. The camera itself never moves sideways: the robot and
   * the ring are placed in camera space.
   */
  private followCar(distance: number, dt: number, snap: boolean) {
    const { x, z } = sampleDrive(this.path, distance, this.eyePoint);
    const target = shotAt(distance, this.shot);
    const turn = roadTurn(this.path, distance);
    const eye = this.eye;
    if (snap) {
      for (const key of ["yaw", "tilt", "far", "zoom"] as const) {
        eye[key].x = target[key];
        eye[key].v = 0;
      }
      eye.turn.x = turn;
      eye.turn.v = 0;
    } else {
      for (const key of ["yaw", "tilt", "far", "zoom"] as const) springTo(eye[key], target[key], SHOT_RESPONSE, dt);
      springTo(eye.turn, turn, TURN_RESPONSE, dt);
      // Lagging no further than TURN_LAG behind the road, so it stays on the road's right.
      const lag = eye.turn.x - turn;
      if (Math.abs(lag) > TURN_LAG) {
        eye.turn.x = turn + Math.sign(lag) * TURN_LAG;
        eye.turn.v = 0;
      }
    }
    const shot = {
      yaw: clamp(eye.yaw.x, -MAX_YAW, MAX_YAW),
      tilt: Math.max(eye.tilt.x, MIN_TILT),
      far: eye.far.x,
      zoom: Math.max(1, eye.zoom.x),
    };
    const yaw = eye.turn.x - Math.PI / 2 + shot.yaw;
    // Banking into the turn, as a camera car's camera does.
    const yawRate = dt > 0 && !snap ? (yaw - this.eyeYaw) / dt : 0;
    this.eyeYaw = yaw;
    const bank = this.reducedMotion ? 0 : clamp(-yawRate * BANK, -MAX_BANK, MAX_BANK);
    this.view.roll = damp(this.view.roll, bank, 3, dt);
    // Narrow screens already watch from further back (`viewDistance`): pulling
    // back further there would bring far more of the map into view on a phone,
    // so there the lens stays as long as it needs to keep the car the size it
    // would be in the shot, and no longer.
    const narrow = this.viewDistance > VIEW_DISTANCE * 1.15;
    const shotFar = narrow ? Math.min(shot.far, 1.05) : shot.far * (1 + SPEED_PULL * clamp(Math.abs(this.eyeRoad.v) / 90));
    const zoom = narrow ? Math.max(1, (shot.zoom * shotFar) / shot.far) : shot.zoom;
    const far = this.viewDistance * shotFar;
    const low = (this.carLowShare() * far * TAN_HALF_FOV) / zoom;
    const sin = Math.sin(shot.tilt);
    const cos = Math.cos(shot.tilt);
    // The point `far` along the view axis, then `low` down the screen (camera up is (0, cos, -sin)).
    const camera = this.stage.camera.position;
    const tx = 0;
    const ty = CAMERA_LIFT - far * sin - low * cos;
    const tz = camera.z - far * cos + low * sin;
    // Turned by `yaw` about y, the car's spot (x, z) lands at (x cos + z sin, -x sin + z cos).
    const yc = Math.cos(yaw);
    const ys = Math.sin(yaw);
    this.world.rotation.y = yaw;
    this.view.zoom = zoom;
    this.view.pitch = -shot.tilt;
    // The camera rises with the car over the bridge, but only partly, so the climb shows.
    this.world.position.set(tx - (x * yc + z * ys), ty - roadHeight(distance) * BRIDGE_FOLLOW, tz - (-x * ys + z * yc));
  }

  /**
   * Where the car sits below the middle of the frame (a share of half the
   * frame's height): CAR_LOW, unless the arrival banner would then cover it,
   * as on phones, where the banner is tall and the tab bar takes the bottom.
   * Then the car rides just high enough to clear the tallest banner.
   */
  private carLowShare(): number {
    const { width, height } = this.stage;
    const half = height / 2;
    const bannerTop = this.screenFloor(height) - (width < 760 ? 14 : 24) - this.cardHeight;
    const carY = Math.min(half * (1 + CAR_LOW), bannerTop - CAR_BANNER_GAP);
    return clamp((carY - half) / half, CAR_HIGHEST, CAR_LOW);
  }

  /** `trip`: how far along a section link's trip (0–1), or null. */
  private updateRobot(dt: number, time: number, index: number, t: number, trip: number | null) {
    const from = STATIONS[index]!;
    const to = STATIONS[index + 1]!;
    this.pose(from, this.poseA);
    this.pose(to, this.poseB);

    // Leaving the car, the robot first jumps clear of it before heading off.
    const e = easeInOutCubic(index === 7 ? smoothstep(0.15, 1, t) : t);
    const target = this.target;
    target.position.lerpVectors(this.poseA.position, this.poseB.position, e);
    target.quaternion.slerpQuaternions(this.poseA.quaternion, this.poseB.quaternion, e);
    target.scale = lerp(this.poseA.scale, this.poseB.scale, e);

    // On a trip to the stack, the projects or the drive, the robot's place
    // there comes from scene parts that hold still meanwhile (the drum, the
    // line, the car), so it rides the page where it set off and glides over
    // once they are in place.
    const unknown = (FIXED_STATIONS.has(from) ? 0 : 1 - e) + (FIXED_STATIONS.has(to) ? 0 : e);
    const holding = trip !== null && unknown > 0.01;
    if (holding) copyPose(this.tripHold, target);

    // Tricks between stops: a lift, a flip, a hop onto the rail, a soft landing
    // in the car, a roll out of it.
    const flair = this.reducedMotion ? 0 : 1;
    const w = arc(t) * flair;
    const sc = target.scale;
    let pitch = 0;
    let yaw = 0;
    let roll = 0;
    const turn = (a: number, b: number) =>
      Math.PI * 2 * easeInOutCubic(smoothstep(a, b, t)) * flair;
    switch (holding ? -1 : index) {
      case 0:
        target.position.x += -Math.sin(Math.PI * 2 * t) * 0.9 * sc * flair;
        target.position.y += (1 - Math.cos(Math.PI * 2 * t)) * 0.55 * sc * flair;
        break;
      case 1:
        target.position.y += w * 1.0 * sc;
        pitch = turn(0.15, 0.85);
        break;
      case 3:
        // From the drum down onto the top of the rail, with a barrel roll.
        target.position.y += w * 0.7 * sc;
        roll = turn(0.2, 0.8);
        break;
      case 5:
        target.position.y += w * 0.9 * sc;
        break;
      case 7: {
        // Jump straight up out of the seat, clear of the car, then tumble away.
        const jump = easeOutCubic(smoothstep(0, 0.2, t));
        target.position.y += jump * (1 - e) * CAR_CLEARANCE + w * 0.6 * sc;
        roll = -turn(0.3, 0.9);
        break;
      }
    }

    // Surfing a trip: up over the page, leaning into the way it goes.
    if (trip !== null && this.trip) {
      const way = Math.sign(this.trip.to - this.trip.from);
      target.position.y += arc(trip) * 0.35 * sc * flair;
      pitch += way * 0.45 * arc(trip) * flair;
    }

    // Intro: fly in from the far top-right, bank, land with a small dip.
    const intro = this.introState;
    const away = 1 - intro.fly;
    target.position.x += 6 * away;
    target.position.y += 4.5 * away + arc(intro.fly) * 0.6 * sc - arc(intro.land) * 0.22 * sc;
    target.position.z += -7 * away;
    roll += away * 0.9;
    yaw -= away * 0.8;

    // Wherever it has been dragged to (screen px, at its own depth).
    const offset = this.drag.offset;
    if (offset.x !== 0 || offset.y !== 0) {
      const perPx = this.stage.unitsPerPixel(-target.position.z);
      target.position.x += offset.x * perPx;
      target.position.y -= offset.y * perPx;
    }

    this.q1.setFromEuler(this.e1.set(pitch, yaw, roll));
    target.quaternion.multiply(this.q1);

    // While the full-size viewer is open it flies over to hover at the screenshot.
    const viewer = this.robotOnTop ? this.viewer : null;
    if (viewer) this.viewerPose(viewer, time, target);

    // Follow the target smoothly; snap on the first frame.
    const smooth = this.smoothPose;
    const before = this.v1.copy(smooth.position);
    if (this.first) {
      smooth.position.copy(target.position);
      smooth.quaternion.copy(target.quaternion);
      smooth.scale = target.scale;
      this.first = false;
    } else {
      // Lazier on a section link's trip and just after, so the robot surfs over.
      const response = trip !== null || time < this.glideUntil ? this.glideResponse : 11;
      const alpha = 1 - Math.exp(-response * dt);
      smooth.position.lerp(target.position, alpha);
      smooth.quaternion.slerp(target.quaternion, alpha);
      smooth.scale = damp(smooth.scale, target.scale, response, dt);
    }
    // In the car the robot is bolted to the seat: smoothing would leave it
    // trailing behind (outside the car) whenever the car moves fast on screen.
    let strapped = trip !== null
      ? 0
      : index === 5
        ? smoothstep(0.8, 0.97, t)
        : index === 6
          ? 1
          : index === 7
            ? 1 - smoothstep(0, 0.12, t)
            : 0;
    // Just after a trip it glides into the seat rather than snapping there.
    if (strapped > 0 && time < this.glideUntil) strapped *= smoothstep(this.arrivedAt, this.glideUntil, time);
    if (strapped > 0) {
      smooth.position.lerp(target.position, strapped);
      smooth.quaternion.slerp(target.quaternion, strapped);
      smooth.scale = lerp(smooth.scale, target.scale, strapped);
    }
    if (dt > 0) this.robotVelocity.subVectors(smooth.position, before).divideScalar(dt);

    // Lean into the direction of travel (not while sitting in the car).
    const free = 1 - strapped;
    const lean = this.q1.setFromEuler(
      this.e1.set(
        clamp(this.robotVelocity.y * 0.03, -0.35, 0.35) * free,
        0,
        clamp(-this.robotVelocity.x * 0.07, -0.55, 0.55) * free,
      ),
    );
    const root = this.robot.root;
    root.position.copy(smooth.position);
    root.quaternion.copy(smooth.quaternion).multiply(lean);
    if (this.aboutTurn.progress < 1) {
      // Apply the timed turn after scroll smoothing, so the face swap and rotation stay in sync.
      const turn = 2 * Math.PI * easeInOutSine(this.aboutTurn.progress);
      if (this.aboutTurn.kind === "enter") root.rotateX(-turn);
      else root.quaternion.premultiply(this.q2.setFromEuler(this.e1.set(0, turn, 0)));
    }
    root.scale.setScalar(smooth.scale);

    // Body language.
    const robot = this.robot;
    // It folds into the sitting pose while still above the cabin, and only
    // stands up once it has jumped clear of the car.
    robot.seated =
      index === 5
        ? smoothstep(0.7, 0.88, t)
        : index === 6
          ? 1
          : index === 7
            ? 1 - smoothstep(0.06, 0.22, t)
            : 0;
    // At the tech stack it either works its touch screen (looking down at
    // it, tapping), or presents the panels from the side, swiping (its arm
    // moving) while they slide.
    const onDeck =
      index === 2
        ? 1
        : index === 1
          ? smoothstep(0.75, 1, t)
          : index === 3
            ? 1 - smoothstep(0, 0.25, t)
            : 0;
    const atConsole = this.deck.robotStance().console;
    const swipe = this.reducedMotion || atConsole ? 0 : clamp(Math.abs(this.deckSpeed) * 1.4);
    // By the projects line (and over the open viewer) it holds a tablet like
    // the tech stack's touch screen and swipes it as the gallery moves on.
    const onRail = viewer
      ? 1
      : index === 4
        ? 1
        : index === 3
          ? smoothstep(0.75, 1, t)
          : index === 5
            ? 1 - smoothstep(0, 0.2, t)
            : 0;
    const railHands = onRail > onDeck;
    // From the tech stack to the projects it carries the same tablet over.
    const carrying = atConsole && index === 3 ? 1 : 0;
    robot.console = Math.max(atConsole ? onDeck : 0, onRail, carrying);
    robot.swipe = railHands ? this.railFinger : this.fingerX;
    robot.swipeUp = railHands ? this.railRise : 0;
    robot.touch = (railHands ? this.railTouch : this.fingerTouch) * robot.console;
    robot.headPitch = 0.28 * robot.console;
    // The same tablet at the tech stack (circle and drums), showing the panels.
    const deckTablet = atConsole ? onDeck : 0;
    if (railHands) this.tablet.show(this.galleryShots, this.tabletAt, this.tabletRise);
    else this.tablet.show(this.deck.slides, this.deckPos);
    this.tablet.update(
      railHands ? this.railTouch : this.fingerTouch,
      Math.max(deckTablet, onRail, carrying),
    );
    robot.present = Math.max(
      index === 0 ? smoothstep(0.85, 1, t) : index === 1 ? 1 - smoothstep(0, 0.15, t) : 0,
      atConsole ? 0 : (1 - 0.45 * swipe) * onDeck,
    );
    const transit = index % 2 === 1 || index === 0 ? arc(t) : 0;
    const speed = this.robotVelocity.length();
    robot.thrust =
      intro.active && intro.fly < 1 ? 1 : 0.42 + 0.58 * transit + Math.min(0.35, speed * 0.04);
    robot.power = intro.power;

    const atHero = index === 0 && t < 0.02 && !intro.active;
    const atContact = index === 7 && t > 0.97;
    const greet = (atHero || atContact) && time % 7 < 2.2 ? 1 : 0;
    this.waveNow = damp(this.waveNow, Math.max(greet, intro.wave, 0.7 * swipe * onDeck), 6, dt);
    robot.wave = this.waveNow;
    // Driving: hands on the wheel, eyes on the road (glancing into the
    // turns). As the car comes to a stop it turns its face to the camera,
    // wherever the camera is, and back to the road as it pulls away.
    robot.steer = this.car.steering * robot.seated;
    if (robot.seated > 0) {
      // Eased in time, not straight from the speed: braking hard (a fast
      // scroll) would otherwise snap the head round and the wheel down.
      const parked = 1 - smoothstep(PARKED_SPEED * 0.4, PARKED_SPEED * 1.6, Math.abs(this.carSpeed));
      springTo(this.parkedSpring, parked, parked > this.parkedSpring.x ? 4.5 : 9, dt);
      const stopped = clamp(this.parkedSpring.x);
      const head = root.worldToLocal(robot.headTop(this.v1));
      const eye = root.worldToLocal(this.stage.camera.getWorldPosition(this.v2)).sub(head);
      const look = clamp(Math.atan2(eye.x, eye.z), -HEAD_TURN_LIMIT, HEAD_TURN_LIMIT);
      const lookUp = -clamp(Math.atan2(eye.y, Math.hypot(eye.x, eye.z)), -0.35, 0.45);
      robot.headYaw = lerp(this.car.steering * 0.35, look, stopped) * robot.seated;
      robot.headPitch += lookUp * stopped * robot.seated;
      // The head is wider than the gap to the steering wheel, so the wheel
      // tips down on its dashboard hinge (the hands following it) as the
      // robot turns to the camera.
      robot.wheelDrop = stopped;
      this.car.dropWheel(stopped);
    } else {
      robot.headYaw = 0;
      robot.wheelDrop = 0;
      this.car.dropWheel(0);
      this.parkedSpring.x = this.parkedSpring.v = 0;
    }

    // The car sinks as the robot lands in the seat and springs up as it jumps out.
    const inSeat = robot.seated > 0.97;
    if (this.wasSeated !== null && inSeat !== this.wasSeated) this.car.bump(inSeat ? 1 : -0.6);
    this.wasSeated = inSeat;
    robot.update(dt, time);
  }

  /** Target pose of the robot at a station, in camera space. */
  private pose(station: Station, out: Pose) {
    switch (station) {
      case "hero":
      case "about":
      case "contact": {
        const box = this.anchorBoxes[station];
        // Past the last station (phones, where the contact form runs on below
        // the screen) the robot scrolls on with its placeholder instead of
        // hanging over the form.
        const at = station === "contact" ? Math.max(this.stations.contact, this.frameScroll) : this.stations[station];
        const screenY = box.y - at;
        out.scale = clamp(
          (box.height * this.stage.unitsPerPixel(ROBOT_DISTANCE) * 0.8) / ROBOT_HEIGHT,
          0.42,
          1.3,
        );
        this.stage.screenToCamera(box.x, screenY, ROBOT_DISTANCE, out.position);
        out.position.y -= ROBOT_CENTER_Y * out.scale;
        out.quaternion.setFromEuler(this.e1.set(0, STATION_YAW[station] ?? 0, 0));
        return;
      }
      case "ringIn":
      case "ringOut": {
        // In the middle of the circle at its touch screen, or beside the
        // panels at its control pad, leaning a little into each swipe.
        const stance = this.deck.robotStance();
        out.scale = this.deck.group.scale.x * stance.scale;
        this.deck.robotSpot(out.position);
        const lean =
          this.reducedMotion || stance.console ? 0 : clamp(this.deckSpeed * 0.12, -0.12, 0.12);
        out.quaternion.setFromEuler(this.e2.set(0, stance.yaw, lean));
        return;
      }
      case "railIn":
      case "railOut": {
        // Both ends are the same spot by the line, so the robot waits there as the projects pass.
        this.railPose(out);
        return;
      }
      case "carIn":
      case "carOut": {
        const camera = this.stage.camera;
        this.car.seat.getWorldPosition(out.position);
        camera.worldToLocal(out.position);
        this.car.seat.getWorldQuaternion(out.quaternion);
        out.quaternion.premultiply(this.q2.copy(camera.quaternion).invert());
        out.scale = SEATED_SCALE;
        return;
      }
    }
  }

  /**
   * The car drives on without stopping; each card pops up as the car nears
   * its sign and goes once the car has passed it. The pop runs on time, not
   * scroll, so it plays out the same however fast you scroll.
   */
  /**
   * The lowest screen y the page's own pop-ups may reach: the top of the
   * phones' tab bar while it shows, else the bottom of the screen.
   */
  private screenFloor(height: number): number {
    // Looked up again if React has replaced it since the tour started.
    if (!this.dom.tabBar?.isConnected) this.dom.tabBar = document.querySelector<HTMLElement>("[data-tour-tabbar]");
    const rect = this.dom.tabBar?.getBoundingClientRect();
    // Hidden (display: none) on wide screens: an empty box.
    if (!rect || rect.height === 0) return height;
    return Math.min(height, rect.top - 8);
  }

  private updateCards(presence: number, dt: number) {
    // Away from the map, with every banner gone and hidden: nothing to measure or write.
    const idle = presence <= 0.6 && this.cardPop.every((pop) => pop === 0);
    if (idle && this.cardsIdle) return;
    this.cardsIdle = idle;
    const { width, height } = this.stage;
    const mobile = width < 760;
    const section = this.dom.experience.getBoundingClientRect();
    const sectionTop = section.top;
    // The banner docks at the bottom of the section, not of the window: the
    // section is 100svh and clips, and on phones the window grows taller than
    // that once the browser's toolbar slides away.
    const floor = Math.min(this.screenFloor(height), section.bottom);
    if (this.driveTrigger.isActive) {
      let reached = -1;
      this.dom.cards.forEach((_, i) => {
        if (this.carS > (STOP_DISTANCES[i] ?? Infinity) - CARD_BEFORE) reached = i;
      });
      this.announce("experience", reached);
    }

    this.dom.cards.forEach((card, i) => {
      // rel < 0: the sign is ahead of the car (in road distance).
      const rel = this.carS - (STOP_DISTANCES[i] ?? Infinity);
      const wanted = presence > 0.6 && rel > -CARD_BEFORE && rel < CARD_AFTER;
      const pop = this.reducedMotion
        ? Number(wanted)
        : approach(
            this.cardPop[i] ?? 0,
            wanted ? 1 : 0,
            dt / (wanted ? CARD_POP_IN : CARD_POP_OUT),
          );
      this.cardPop[i] = pop;
      // Coming: fades in and rises a few pixels from just under full size, no
      // overshoot. Going: fades out with the slightest shrink.
      const eased = easeOutCubic(pop);
      const opacity = wanted ? eased : pop;
      const grow = wanted ? 0.97 + 0.03 * eased : 0.98 + 0.02 * pop;
      const rise = wanted ? (1 - eased) * 8 : 0;

      const fade = `${opacity.toFixed(3)} ${opacity > 0.01 ? "visible" : "hidden"}`;
      if (fade !== this.cardStyle[i]) {
        this.cardStyle[i] = fade;
        card.style.opacity = opacity.toFixed(3);
        card.style.visibility = opacity > 0.01 ? "visible" : "hidden";
      }
      card.toggleAttribute("data-live", wanted && pop > 0.6);
      if (opacity <= 0.01) return;

      // A sat-nav banner docked at the bottom centre, below the car, so the
      // road ahead and the landmark stay in view. Its width is set in CSS.
      const x = width / 2;
      const y = floor - (mobile ? 14 : 24);
      const scale = 1;
      card.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + rise - sectionTop).toFixed(1)}px, 0) translate(-50%, -100%) scale(${(scale * grow).toFixed(3)})`;
    });
  }

  private measureBubble() {
    this.bubbleWidth = this.dom.bubble.offsetWidth;
    this.bubbleHeight = this.dom.bubble.offsetHeight;
  }

  private updateBubble(index: number, t: number) {
    const lines = this.copy.robot;
    const drive = this.driveTrigger.progress;
    const stack = this.stackTrigger.progress;
    const projects = this.projectsTrigger.progress;
    let message = "";
    if (this.introState.active) message = this.introState.line ? lines[this.introState.line] : "";
    else if (index === 0 && t < 0.03) message = lines.tour;
    else if ((index === 0 && t > 0.93) || (index === 1 && t < 0.05)) message = lines.about;
    else if ((index === 1 && t > 0.98) || (index === 2 && stack < 0.2)) message = lines.stack;
    else if ((index === 3 && t > 0.98) || (index === 4 && projects < 0.08))
      message = lines.projects;
    else if ((index === 5 && t > 0.98) || (index === 6 && drive < 0.06)) message = lines.experience;
    // Not once the robot has scrolled up under the header with its placeholder.
    else if (index === 7 && t > 0.92 && this.anchorBoxes.contact.y - this.frameScroll > this.navHeight)
      message = lines.contact;

    const bubble = this.dom.bubble;
    if (message !== this.bubbleMessage) {
      this.bubbleMessage = message;
      if (message) {
        this.dom.bubbleText.textContent = message;
        this.measureBubble();
      }
      bubble.toggleAttribute("data-visible", Boolean(message));
    }
    if (!message) return;

    this.robot.headTop(this.v2);
    this.stage.worldToScreen(this.v2, this.point);
    if (!this.point.visible) return;

    const { width, height } = this.stage;
    const margin = 12;
    const w = this.bubbleWidth;
    // Tablets keep the compact rail down the left edge (16-88px, Nav.module.css).
    const start = width > 520 && width <= 900 ? 88 + margin : margin;
    if (width < 760 || this.coarsePointer.matches) {
      const gap = 8;
      const navBottom = this.navHeight + gap;
      const x = clamp(this.point.x - w / 2, start, width - margin - w);
      let y = this.point.y - gap - this.bubbleHeight;
      if (y < navBottom) {
        // When the antenna is close to the header, stack the message below
        // the robot so it stays clear of both the antenna and the controls.
        this.robot.root.localToWorld(this.v1.set(0, ROBOT_CENTER_Y - ROBOT_HEIGHT / 2, 0));
        this.stage.worldToScreen(this.v1, this.rootPoint);
        const floor = this.screenFloor(height) - margin;
        y = clamp(this.rootPoint.y + gap, navBottom, Math.max(navBottom, floor - this.bubbleHeight));
      }
      bubble.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      return;
    }

    // Just above the head's top-right corner, beside the antenna, at the
    // robot's own scale: `unit` is one of the robot's scene units in pixels,
    // measured across the screen (along the camera's right), which no camera
    // tilt foreshortens. Flips to the left side without room; never off the
    // screen. Seated in the car, seen from above, beside the head is over the
    // car, so the bubble rises above the head instead.
    const scale = this.robot.root.getWorldScale(this.v1).x;
    this.v1.setFromMatrixColumn(this.stage.camera.matrixWorld, 0).multiplyScalar(scale).add(this.v2);
    this.stage.worldToScreen(this.v1, this.rootPoint);
    const unit = clamp(Math.hypot(this.rootPoint.x - this.point.x, this.rootPoint.y - this.point.y), 40, 400);
    const reach = 0.33 * unit;
    const fitsRight = this.point.x + reach + w <= width - margin;
    const left = !fitsRight && this.point.x - reach - w >= start;
    const x = left ? this.point.x - reach - w : clamp(this.point.x + reach, start, width - margin - w);
    const seated = clamp(this.robot.seated, 0, 1);
    let y = this.point.y + (0.45 - 0.55 * seated) * unit;
    y = Math.max(this.navHeight + 8, y);
    bubble.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(0, -100%)`;
  }
}
