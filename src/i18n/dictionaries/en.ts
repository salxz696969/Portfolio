import type { Dictionary } from "../types";

export const en: Dictionary = {
  meta: {
    title: "Sao Visal · Software Developer",
    description:
      "Sao Visal is a Software Developer and AI Developer Intern in Phnom Penh, Cambodia. Take a robot-guided tour of who I am, my tech stack, my projects and my experience.",
  },
  person: {
    name: "Sao Visal",
    role: "Software Developer",
    location: "Phnom Penh, Cambodia",
  },
  nav: {
    sections: "Sections",
    about: "About",
    stack: "Stack",
    projects: "Projects",
    experience: "Experience",
    contact: "Contact",
    home: "Home",
    cv: "View CV",
    language: "Language",
    settings: "Settings",
    tui: "Terminal",
    tuiHint: "Open the terminal version",
    tuiResize: "Resize terminal panel",
    appearance: {
      button: "Colours",
      mode: "Mode",
      dark: "Dark",
      light: "Light",
      accent: "Accent",
      accents: {
        azure: "Azure",
        indigo: "Indigo",
        fuchsia: "Fuchsia",
        sakura: "Sakura",
        ruby: "Ruby",
        tangerine: "Tangerine",
        gold: "Gold",
        emerald: "Emerald",
        custom: "Custom",
      },
      customColor: {
        color: "Color",
        hue: "Hue",
        saturation: "Saturation",
        brightness: "Brightness",
        invalid: "Enter a valid CSS color.",
      },
    },
  },
  social: {
    listLabel: "Social and contact links",
    github: "GitHub",
    linkedin: "LinkedIn",
    email: "Email",
    phone: "Phone",
  },
  hero: {
    titleBefore: "Hi, I'm",
    titleStop: ".",
    contact: "Contact me",
    scroll: "scroll, I'll show you around",
    loading: {
      title: "waiting for the bot",
      engine: "3D engine",
      models: "robot model",
      landing: "landing",
      ok: "ok",
      hint: "the robot is on its way",
    },
  },
  overlay: {
    close: "Close",
  },
  cv: {
    title: "Curriculum vitae",
    download: "Download",
    loading: "Loading CV…",
    open: "Open CV",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    previewFailed: "The CV preview could not load.",
  },
  quickContact: {
    title: "Send me a message",
    call: "Call",
  },
  about: {
    title: "About me",
    intro:
      "I'm a software developer who builds web apps and AI tools. I learned through internships and team projects, and I enjoy solving real problems with practical software.",
    now: { label: "Now", value: "AI Developer Intern", detail: "CamCyber · since Aug 2026" },
    education: {
      label: "Education",
      value: "Bachelor of Computer Science",
      detail: "CADT · 2024 – present",
    },
    location: { label: "Location", value: "Phnom Penh", detail: "Cambodia · UTC+7" },
    languages: {
      label: "Languages",
      items: [
        { name: "Khmer", level: "Native", fill: 100 },
        { name: "English", level: "IELTS 6.0", fill: 67 },
        { name: "Japanese", level: "JLPT N4", fill: 33 },
      ],
    },
  },
  stack: {
    title: "Tech stack",
    groups: {
      languages: "Languages",
      frontend: "Frontend & Mobile",
      backend: "Backend",
      databases: "Databases",
      ai: "AI Tools",
      tools: "Tools & Cloud",
    },
  },
  projects: {
    title: "Projects",
    live: "Live site",
    code: "Source code",
    gallery: {
      expand: "View {name} screenshots full size",
      close: "Close",
      previous: "Previous screenshot",
      next: "Next screenshot",
      shot: "{name}, screenshot {n} of {total}",
    },
    entries: {
      duke: {
        name: "Duke AI",
        kind: "AI assistant",
        role: "AI Developer Intern · CamCyber",
        summary:
          "A chat assistant inside NexTask, a project management web app. It reads chat messages and calls the platform's API to read and change projects and tasks.",
        shots: [
          "Chat beside your projects",
          "Thinking and questions",
          "Charts and confirm-first actions",
          "Task receipts and slash commands",
          "MCP connections and screenshots",
          "Wallpapers and memory",
          "On a phone",
        ],
      },
      nakatani: {
        name: "Nakatani",
        kind: "Business web app",
        role: "Full-Stack Developer Intern · NEXT MAKE",
        summary:
          "An admin web app for a car service business in Japan. It stores customers, their cars, loaner cars, staff and jobs.",
        shots: ["Dashboard"],
      },
      slop: {
        name: "Slop Factory",
        kind: "Desktop app",
        role: "Personal project · Fork of T3 Code",
        summary:
          "My own build of T3 Code for running coding agents like Claude Code and Codex. I forked it to see how much lighter it could be, and rebuilt it as one Rust program. In my tests it uses about a fifth of the memory and opens in under a second. It also serves a web page, so I can follow and answer agents from my phone.",
        shots: [
          "A control panel for coding agents",
          "A reply with code and test results",
          "Agents ask before they decide",
          "Changes to review, line by line",
          "A terminal beside the chat",
          "The same chats on a phone",
        ],
      },
      tui: {
        name: "Portfolio-TUI",
        kind: "Terminal app",
        role: "Personal project",
        summary:
          "My portfolio as a terminal app built with React and Ink. It runs in a terminal, and ttyd serves it in the browser.",
        shots: [
          "A portfolio in the terminal",
          "About",
          "Experience",
          "Projects",
          "Skills with logos",
        ],
      },
      komplex: {
        name: "KOMPLEX",
        kind: "Learning platform",
        role: "Team project · Capstone project",
        summary:
          "An open-source STEM learning site for Cambodian high-school students. Lessons are in Khmer and follow the national curriculum.",
        shots: [
          "STEM lessons in Khmer",
          "Lessons by grade and subject",
          "3D models",
          "Interactive graphs",
          "Video lessons",
          "Forum",
          "AI tutor",
          "On a phone",
        ],
      },
      food: {
        name: "Smart Food Delivery",
        kind: "Machine learning app",
        role: "Team project · CADT",
        summary:
          "Predicts food delivery time. You pick a restaurant, a drop-off point and an order time, and it returns the estimate from five models.",
        shots: [
          "Delivery time prediction",
          "Pick a drop-off",
          "The estimate",
          "Route explorer",
          "The dataset",
          "What drives delivery time",
          "How the models compare",
        ],
      },
      epl: {
        name: "Premier League Predictor",
        kind: "Machine learning app",
        role: "Team project · CADT",
        summary:
          "Predicts win, draw or loss for 2019/20 Premier League matches. The features are team form, expected goals and fixture congestion, computed only from data before kick-off.",
        shots: [
          "Match predictions",
          "Match predictor",
          "What each safeguard is worth",
          "Model accuracy",
        ],
      },
      daklouk: {
        name: "Dak Louk",
        kind: "Mobile marketplace",
        role: "Team project · CADT",
        summary:
          "A Flutter marketplace app with user and merchant modes. Merchants post products and run live streams; users browse, order and chat. Data is stored in SQLite.",
        shots: ["A marketplace app", "Sign up and the feed", "Orders"],
      },
      applyjob: {
        name: "Apply Job CLI",
        kind: "Command-line tool",
        role: "Personal project",
        summary:
          "A command-line tool that prepares job applications. It writes the message, stages a CV and cover letter as PDFs, and opens a draft in your own Gmail or Telegram account for you to review and send.",
        shots: [
          "From the terminal or an agent",
          "A few prompts",
          "Gmail application draft",
          "Telegram attachment preview",
          "For AI agents",
        ],
      },
      anki: {
        name: "Anki Clone",
        kind: "Study app",
        role: "Personal project",
        summary:
          "A Japanese vocabulary trainer with spaced repetition. It shows a kanji, you type the kana reading, then rate the card easy, medium or hard to set its next review date.",
        shots: ["Japanese vocabulary trainer", "Sign in", "Type the reading", "The answer"],
      },
    },
  },
  experience: {
    title: "Experience",
    photo: "Photo {n} of {total}",
    places: { home: "Angk Ta Saom", city: "Phnom Penh" },
    entries: {
      cadt: {
        org: "Cambodia Academy of Digital Technology",
        kind: "Education",
        roles: ["Computer Science", "Software Engineering"],
        period: "2024 – Present",
        summary:
          "Final-year student focused on software engineering, system design and building real projects in teams.",
      },
      ngep2: {
        org: "Next-Gen Engagement Program · Batch II",
        kind: "Program",
        roles: ["Tutoring", "Team Project"],
        period: "Aug – Sep 2025",
        summary:
          "Tutored CADT juniors on algorithms, JavaScript, web design and databases, then won 2nd place building KOMPLEX with my team.",
      },
      nextmake: {
        org: "NEXT MAKE inc.co",
        kind: "Internship",
        roles: ["Full-Stack Developer Intern"],
        period: "Apr – Jul 2026",
        summary: "Developed and maintained a full-stack web application for a Japanese client.",
      },
      ngep3: {
        org: "Next-Gen Engagement Program · Batch III",
        kind: "Program",
        roles: ["Mentor"],
        period: "Aug – Sep 2026",
        summary:
          "Mentored CADT juniors building a real-world application as a team, and shared practical skills and resources.",
      },
      camcyber: {
        org: "CamCyber Tech Team",
        kind: "Internship",
        roles: ["AI Engineer Intern"],
        period: "Aug 2026 – Present",
        summary:
          "Built an AI chatbot with MCP tool integrations, so outside AI apps can work with the platform.",
      },
    },
  },
  contact: {
    title: "Contact",
    nameLabel: "Name",
    emailLabel: "Email",
    messageLabel: "Message",
    send: "Send message",
    sending: "Sending…",
    sent: "Thanks! Your message is on its way. I'll get back to you soon.",
    failed: "Sorry, that didn't go through. You can email me directly:",
    invalid: "Please fill in your name, a valid email and a message.",
    subject: "Hello from {name}",
  },
  notFound: { title: "My robot couldn't find that page.", back: "Back to the tour" },
  robot: {
    greeting: "Hi! I'm Visal 👋",
    tour: "Scroll down, I'll show you around.",
    about: "This is me!",
    stack: "My toolbox. Keep scrolling and I'll walk you through it!",
    projects: "Here's what I've built.",
    experience: "Buckle up! 🚗",
    contact: "Thanks for the ride. Say hi!",
  },
};
