import type { Dictionary } from "../types";

export const en: Dictionary = {
  meta: {
    title: "Sao Visal · Full-Stack Developer",
    description:
      "Sao Visal is a Full-Stack Developer and AI Developer Intern in Phnom Penh, Cambodia. Take a robot-guided tour of who I am, my tech stack and my experience.",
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
    lead: "I build full-stack web apps and AI tools, from the database to the interface. Right now I'm an AI Developer Intern at CamCyber.",
    contact: "Contact me",
    cv: "Download CV",
    scroll: "scroll, I'll show you around",
  },
  about: {
    title: "Who I am",
    paragraphs: [
      "I'm a Full-Stack Developer with hands-on experience in web development and AI applications through internships and team projects. I enjoy solving real-world problems, learning new technologies and building practical software.",
      "I'm in the final year of a Computer Science degree at CADT, specialising in Software Engineering. At NEXT MAKE I worked on a full-stack web app for a Japanese client; now, at CamCyber, I build AI chatbot features and MCP integrations that let outside AI apps work with the platform. I also mentor CADT juniors as they build their first real projects.",
    ],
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
    gmail: "Open in Gmail",
    invalid: "Please fill in your name, a valid email and a message.",
    opening: "Opening your email app…",
    subject: "Hello from {name}",
    locationLabel: "Location",
  },
  robot: {
    greeting: "Hi! I'm Visal 👋",
    tour: "Scroll down, I'll show you around.",
    about: "This is me!",
    stack: "My toolbox. Keep scrolling and I'll walk you through it!",
    experience: "Buckle up! 🚗",
    contact: "Thanks for the ride. Say hi!",
  },
  footer: {
    built: "Designed & built by Sao Visal",
    terminal: "prefer a terminal?",
  },
};
