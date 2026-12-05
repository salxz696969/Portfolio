import type { Dictionary } from "../types";

export const en: Dictionary = {
  meta: {
    title: "Sao Visal · Full-Stack Developer",
    description:
      "Sao Visal is a Full-Stack Developer and AI Developer Intern in Phnom Penh, Cambodia. Take a robot-guided tour of who I am, my tech stack, my projects and my experience.",
  },
  person: {
    name: "Sao Visal",
    role: "Full-Stack Developer",
    location: "Phnom Penh, Cambodia",
  },
  nav: {
    skip: "Skip to content",
    sections: "Sections",
    about: "About",
    stack: "Stack",
    projects: "Projects",
    experience: "Experience",
    contact: "Contact",
    cta: "Let's talk",
    switchLabel: "ខ្មែរ",
    switchAria: "Switch to Khmer",
  },
  social: {
    listLabel: "Social and contact links",
    github: "GitHub",
    linkedin: "LinkedIn",
    email: "Email",
    phone: "Phone",
  },
  hero: {
    kicker: "hello, world",
    titleBefore: "Hi, I'm",
    titleAfter: ".",
    lead: "I build full-stack web apps and AI tools, from the database to the interface.",
    contact: "Contact me",
    cv: "Download CV",
    scroll: "scroll, I'll show you around",
  },
  about: {
    title: "Who I am",
    paragraphs: [
      "I'm a Full-Stack Developer with hands-on experience in web development and AI applications through internships and team projects. I enjoy solving real-world problems, learning new technologies and building practical software.",    ],
    facts: [
      { label: "Currently", value: "AI Developer Intern @ CamCyber" },
      { label: "Studying", value: "Computer Science (SE) @ CADT" },
      { label: "Based in", value: "Phnom Penh, Cambodia" },
      { label: "Speaks", value: "Khmer · English · Japanese (N4)" },
    ],
    softSkillsLabel: "Soft skills",
    softSkills: ["Time management", "Team cooperation", "Fast learner", "Adaptability"],
  },
  stack: {
    title: "Tech stack",
    hint: "keep scrolling to slide through",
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
    hint: "keep scrolling to flip through",
    live: "Live site ↗",
    code: "Code ↗",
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
        features: [
          "Tool calls to list, create and update tasks",
          "Replies can include charts and forms",
          "An MCP server exposes the same tools to other AI clients",
        ],
      },
      nakatani: {
        name: "Nakatani",
        kind: "Business web app",
        role: "Full-Stack Developer Intern · NEXT MAKE",
        summary:
          "An admin web app for a car service business in Japan. It stores customers, their cars, loaner cars, staff and jobs.",
        features: [
          "Dashboard with a timeline of projects and tasks",
          "Customer, car and loaner-car records with history",
          "Staff timecards and role-based permissions",
        ],
      },
      tui: {
        name: "Portfolio-TUI",
        kind: "Terminal app",
        role: "Personal project",
        summary:
          "My portfolio as a terminal app built with React and Ink. It runs in a terminal, and ttyd serves it in the browser.",
        features: [
          "Keyboard and mouse navigation",
          "Logo images in terminals that support inline images",
          "Packaged as a Docker image",
        ],
      },
      komplex: {
        name: "KOMPLEX",
        kind: "Learning platform",
        role: "Team project · Capstone project",
        summary:
          "An open-source STEM learning site for Cambodian high-school students. Lessons are in Khmer and follow the national curriculum.",
        features: [
          "Lessons with Three.js 3D models and interactive graphs",
          "Forums, videos and an AI tutor",
          "Lesson search with MeiliSearch",
        ],
      },
      food: {
        name: "Smart Food Delivery",
        kind: "Machine learning app",
        role: "Team project · CADT",
        summary:
          "Predicts food delivery time. You pick a restaurant, a drop-off point and an order time, and it returns the estimate from five models.",
        features: [
          "Distances from road routes, not straight lines",
          "Five models compared, from a median baseline to XGBoost",
          "Inputs for weather, traffic and the driver",
        ],
      },
      epl: {
        name: "Premier League Predictor",
        kind: "Machine learning app",
        role: "Team project · CADT",
        summary:
          "Predicts win, draw or loss for 2019/20 Premier League matches. The features are team form, expected goals and fixture congestion, computed only from data before kick-off.",
        features: [
          "Six models compared on a held-out test set; XGBoost scored best",
          "Features rebuilt for each split to avoid leakage",
          "Gradio app: pick a match day, get predictions",
        ],
      },
      daklouk: {
        name: "Dak Louk",
        kind: "Mobile marketplace",
        role: "Team project · CADT",
        summary:
          "A Flutter marketplace app with user and merchant modes. Merchants post products and run live streams; users browse, order and chat. Data is stored in SQLite.",
        features: [
          "Posts, products, cart, checkout and order tracking",
          "Live streams with linked products",
          "Chat between users and merchants",
        ],
      },
      anki: {
        name: "Anki Clone",
        kind: "Study app",
        role: "Personal project",
        summary:
          "A Japanese vocabulary trainer with spaced repetition. It shows a kanji, you type the kana reading, then rate the card easy, medium or hard to set its next review date.",
        features: [
          "Next.js API routes with MongoDB; word data cached in Redis",
          "Each session mixes due reviews with new random words",
          "Firebase Auth sign-in; ratings queue in localStorage and sync",
        ],
      },
    },
  },
  experience: {
    title: "Experience",
    hint: "scroll to drive",
    current: "now",
    entries: {
      cadt: {
        org: "Cambodia Academy of Digital Technology",
        role: "B.Sc. Computer Science · Software Engineering",
        period: "2024 – Present",
        points: [
          "Final-year student focused on software engineering, system design and building real projects in teams.",
        ],
      },
      ngep2: {
        org: "Next-Gen Engagement Program · Batch II",
        role: "Teaching & Competition",
        period: "Aug – Sep 2025",
        points: [
          "Tutored CADT juniors on algorithms, JavaScript, web design and database design.",
          "Built KOMPLEX with teammates and won 2nd place in the competition.",
        ],
        linkLabel: "KOMPLEX ↗",
      },
      nextmake: {
        org: "NEXT MAKE inc.co",
        role: "Full-Stack Developer Intern",
        period: "Apr – Jul 2026",
        points: ["Developed and maintained a full-stack web application for a Japanese client."],
      },
      ngep3: {
        org: "Next-Gen Engagement Program · Batch III",
        role: "Mentor",
        period: "Aug – Sep 2026",
        points: [
          "Mentored CADT juniors building a real-world application as a team.",
          "Shared software development knowledge, practical skills and resources.",
        ],
      },
      camcyber: {
        org: "CamCyber Tech Team",
        role: "AI Developer Intern",
        period: "Aug 2026 – Present",
        points: [
          "Developed an AI-powered chatbot application with MCP tool integrations.",
          "Enabled external AI applications to access and interact with the platform through MCP.",
        ],
      },
    },
  },
  contact: {
    title: "Contact",
    heading: "Let's build something together.",
    text: "Have a project, an internship or a question? Send me a message and I'll get back to you.",
    nameLabel: "name",
    emailLabel: "email",
    messageLabel: "message",
    send: "Send message",
    sending: "Sending…",
    sent: "Thanks! Your message is on its way. I'll get back to you soon.",
    failed: "Sorry, that didn't go through. You can email me directly:",
    invalid: "Please fill in your name, a valid email and a message.",
    subject: "Hello from {name}",
    locationLabel: "Location",
  },
  robot: {
    greeting: "Hi! I'm Visal 👋",
    tour: "Scroll down, I'll show you around.",
    about: "This is me!",
    stack: "My toolbox. Keep scrolling and I'll walk you through it!",
    projects: "Here's what I've built.",
    experience: "Buckle up! 🚗",
    contact: "Thanks for the ride. Say hi!",
  },
  footer: {
    built: "Designed & built by Sao Visal",
    terminal: "prefer a terminal?",
  },
};
