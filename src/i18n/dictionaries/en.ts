import type { Dictionary } from "../types";

export const en: Dictionary = {
  meta: {
    title: "Sao Visal · Software Engineer",
    description:
      "Sao Visal is a Software Engineer and AI Developer Intern in Phnom Penh, Cambodia. Take a robot-guided tour of who I am, my tech stack, my projects and my experience.",
  },
  person: {
    name: "Sao Visal",
    role: "Software Engineer",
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
    cv: "View CV",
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
    titleBefore: "Hi, I'm",
    titleAfter: ".",
    contact: "Contact me",
    scroll: "scroll, I'll show you around",
  },
  overlay: {
    close: "Close",
  },
  cv: {
    title: "Curriculum vitae",
    download: "Download CV",
    open: "Open in a new tab",
    unsupported: "Your browser can't show the PDF here. Open it or download it instead.",
  },
  preview: {
    open: "View on {site}",
    loading: "Loading profile…",
    failed: "Couldn't load the live profile right now. You can still open it on GitHub.",
    repos: "repositories",
    followers: "followers",
    following: "following",
    recentRepos: "Recently updated",
    noDescription: "No description",
    about: "About",
    experience: "Experience",
    education: "Education",
  },
  quickContact: {
    title: "Send me a message",
    text: "Write a few lines and it lands straight in my inbox. I usually reply within a day.",
    direct: "Or reach me directly",
    copy: "Copy",
    copied: "Copied",
  },
  about: {
    title: "Who I am",
    paragraphs: [
      "I'm a Software Engineer with hands-on experience in web development and AI applications through internships and team projects. I enjoy solving real-world problems, learning new technologies and building practical software.",    ],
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
        shots: [
          {
            title: "Chat beside your projects",
            text: "Duke AI opens as a panel in NexTask. You ask about your work in plain words, and it reads your projects and tasks through the platform's API.",
          },
          {
            title: "Thinking and questions",
            text: "You can open the steps it took to reach an answer. When it needs to know something, such as which project to use, it asks with options to pick from.",
          },
          {
            title: "Charts and confirm-first actions",
            text: "Answers can come back as charts. Before it changes anything, it shows the change as a form that you confirm or skip.",
          },
          {
            title: "Task receipts and slash commands",
            text: "After it creates or updates a task you get a receipt that links to it. Slash commands start common jobs, like listing your tasks.",
          },
          {
            title: "MCP connections and screenshots",
            text: "Other AI apps, such as ChatGPT or Claude Code, connect to the same tools through MCP. You can draw on a screenshot before you send it.",
          },
          {
            title: "Wallpapers and memory",
            text: "Pick a wallpaper for the chat. It keeps the facts you ask it to remember for each project, and you can see and edit them.",
          },
          {
            title: "On a phone",
            text: "The same chat works on a phone, with charts and quick actions.",
          },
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
        shots: [
          {
            title: "Dashboard",
            text: "A timeline of each staff member's jobs, with the customer, car and loaner-car records behind it. Shown with demo data.",
          },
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
        shots: [
          {
            title: "A portfolio in the terminal",
            text: "Built with React and Ink. ttyd streams the terminal to the browser, so it also runs on the web.",
          },
          {
            title: "About",
            text: "Move between the sections with the arrow keys, the number keys or the mouse.",
          },
          {
            title: "Experience",
            text: "Work, education and programmes, each with its dates.",
          },
          {
            title: "Projects",
            text: "Each project with its stack and links, drawn in the terminal.",
          },
          {
            title: "Skills with logos",
            text: "In terminals that can show inline images, each skill gets its logo.",
          },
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
        shots: [
          {
            title: "STEM lessons in Khmer",
            text: "A free learning site for Cambodian high-school students, following the national curriculum.",
          },
          {
            title: "Lessons by grade and subject",
            text: "Pick a grade, a subject and a topic. Each lesson is in Khmer with the English terms, with worked examples and tips.",
          },
          {
            title: "3D models",
            text: "Molecules and other objects are Three.js models you can turn and zoom inside the lesson.",
          },
          {
            title: "Interactive graphs",
            text: "Move the sliders and the graph redraws, so students see how each value changes the curve.",
          },
          {
            title: "Video lessons",
            text: "Short video lessons for each subject, which you can search by topic.",
          },
          {
            title: "Forum",
            text: "Students ask questions about a lesson, and others reply and like the posts.",
          },
          {
            title: "AI tutor",
            text: "Ask in Khmer or English and get a step-by-step answer, with the formulas written out.",
          },
          {
            title: "On a phone",
            text: "The whole site works on phones, where most students study.",
          },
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
        shots: [
          {
            title: "Delivery time prediction",
            text: "A web app on top of a model trained on 45,584 food delivery orders.",
          },
          {
            title: "Pick a drop-off",
            text: "Choose a restaurant and search for an address or drop a pin. The map draws the road route and gives its distance.",
          },
          {
            title: "The estimate",
            text: "XGBoost gives the delivery time, and the other four models' answers for the same order sit beside it.",
          },
          {
            title: "Route explorer",
            text: "Change the distance, traffic and weather of a sample route to see how each one moves the time.",
          },
          {
            title: "The dataset",
            text: "Browse, sort and filter the orders, raw or cleaned, and download them as CSV.",
          },
          {
            title: "What drives delivery time",
            text: "The analysis looks at each column, and keeps only what is known when the customer orders as a model input.",
          },
          {
            title: "How the models compare",
            text: "Five models scored on the newest orders. XGBoost has the lowest error, about 6 minutes.",
          },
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
        shots: [
          {
            title: "Match predictions",
            text: "Win, draw or loss for 2019/20 matches, from features computed only with data from before kick-off.",
          },
          {
            title: "Match predictor",
            text: "Pick a match day and model, and see each match's predicted result and probabilities.",
          },
          {
            title: "What each safeguard is worth",
            text: "Test accuracy per model with cross-validation off, with leakage, and without the extra data.",
          },
          {
            title: "Model accuracy",
            text: "Six models compared on held-out matches. XGBoost scored best.",
          },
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
        shots: [
          {
            title: "A marketplace app",
            text: "Built with Flutter, with the data in SQLite on the phone.",
          },
          {
            title: "Sign up and the feed",
            text: "Create an account, then browse merchants' posts and featured products.",
          },
          {
            title: "Orders",
            text: "Each order shows its items, total and status.",
          },
        ],
      },
      applyjob: {
        name: "Apply Job CLI",
        kind: "Command-line tool",
        role: "Personal project",
        summary:
          "A command-line tool that prepares job applications. It writes the message, stages a CV and cover letter as PDFs, and opens a draft in your own Gmail or Telegram account for you to review and send.",
        features: [
          "Drafts in Gmail or Telegram, with the PDFs attached on Windows",
          "A saved profile for your name and the PDFs you reuse",
          "Non-interactive JSON output for AI agents and scripts",
        ],
        shots: [
          {
            title: "From the terminal or an agent",
            text: "Answer a few prompts and the draft opens in Telegram with the PDFs attached. Agents call the same command with --json and get one JSON object back.",
          },
          {
            title: "A few prompts",
            text: "Your name, the role, the company and who to send it to. It stages the PDFs in a folder for this application and opens the draft.",
          },
          {
            title: "Gmail application draft",
            text: "Review the recipient, subject, message and both PDF attachments in Gmail before sending.",
          },
          {
            title: "Telegram attachment preview",
            text: "Review the application message, CV and cover letter in Telegram Desktop before sending.",
          },
          {
            title: "For AI agents",
            text: "--prepare-only --json returns the subject, message, folder and attachments as JSON, without opening anything. A second call opens the draft.",
          },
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
        shots: [
          {
            title: "Japanese vocabulary trainer",
            text: "Spaced repetition for kanji: each rating sets when the card comes back.",
          },
          {
            title: "Sign in",
            text: "Sign in with email or Google through Firebase Auth, so your reviews follow you.",
          },
          {
            title: "Type the reading",
            text: "A kanji is shown and you type its kana reading.",
          },
          {
            title: "The answer",
            text: "It shows the reading, the meaning and an example sentence.",
          },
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
