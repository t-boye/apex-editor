import { ITemplate, TemplateCategory } from "../../interfaces/templates";

// Lower Third Templates
export const LOWER_THIRD_TEMPLATES: ITemplate[] = [
  {
    id: "lt-modern-1",
    name: "Modern Minimal",
    description: "Clean, minimal lower third with slide animation",
    category: "lower-third",
    thumbnail: "/templates/lower-thirds/modern-minimal.png",
    duration: 5000,
    trackItems: [
      {
        id: "lt-modern-1-bg",
        type: "image",
        name: "Background Bar",
        display: { from: 0, to: 5000 },
        details: {
          width: 400,
          height: 80,
          backgroundColor: "#8B5CF6",
          borderRadius: 8
        }
      },
      {
        id: "lt-modern-1-name",
        type: "text",
        name: "Name Text",
        display: { from: 200, to: 4800 },
        details: {
          text: "John Doe",
          fontSize: 32,
          fontFamily: "Inter",
          fontWeight: 700,
          color: "#FFFFFF"
        }
      },
      {
        id: "lt-modern-1-title",
        type: "text",
        name: "Title Text",
        display: { from: 400, to: 4600 },
        details: {
          text: "Creative Director",
          fontSize: 18,
          fontFamily: "Inter",
          fontWeight: 400,
          color: "#E0E0E0"
        }
      }
    ],
    customizableFields: [
      {
        id: "name",
        type: "text",
        label: "Name",
        defaultValue: "John Doe",
        targetProperty: "details.text",
        targetItemId: "lt-modern-1-name"
      },
      {
        id: "title",
        type: "text",
        label: "Title",
        defaultValue: "Creative Director",
        targetProperty: "details.text",
        targetItemId: "lt-modern-1-title"
      },
      {
        id: "bgColor",
        type: "color",
        label: "Background Color",
        defaultValue: "#8B5CF6",
        targetProperty: "details.backgroundColor",
        targetItemId: "lt-modern-1-bg"
      }
    ],
    tags: ["minimal", "modern", "professional"]
  },
  {
    id: "lt-bold-1",
    name: "Bold Impact",
    description: "Bold, eye-catching lower third",
    category: "lower-third",
    thumbnail: "/templates/lower-thirds/bold-impact.png",
    duration: 5000,
    trackItems: [
      {
        id: "lt-bold-1-bg",
        type: "image",
        name: "Background",
        display: { from: 0, to: 5000 },
        details: {
          width: 500,
          height: 100,
          backgroundColor: "#EF4444",
          borderRadius: 0
        }
      },
      {
        id: "lt-bold-1-name",
        type: "text",
        name: "Name",
        display: { from: 0, to: 5000 },
        details: {
          text: "JANE SMITH",
          fontSize: 48,
          fontFamily: "Impact",
          fontWeight: 700,
          color: "#FFFFFF",
          textTransform: "uppercase"
        }
      }
    ],
    customizableFields: [
      {
        id: "name",
        type: "text",
        label: "Name",
        defaultValue: "JANE SMITH",
        targetProperty: "details.text",
        targetItemId: "lt-bold-1-name"
      },
      {
        id: "bgColor",
        type: "color",
        label: "Background",
        defaultValue: "#EF4444",
        targetProperty: "details.backgroundColor",
        targetItemId: "lt-bold-1-bg"
      }
    ],
    tags: ["bold", "impact", "youtube"]
  }
];

// Intro Templates
export const INTRO_TEMPLATES: ITemplate[] = [
  {
    id: "intro-logo-reveal",
    name: "Logo Reveal",
    description: "Elegant logo reveal with fade and scale",
    category: "intro",
    thumbnail: "/templates/intros/logo-reveal.png",
    duration: 4000,
    trackItems: [
      {
        id: "intro-logo-bg",
        type: "image",
        name: "Background",
        display: { from: 0, to: 4000 },
        details: {
          backgroundColor: "#1a1a1a",
          width: 1920,
          height: 1080
        }
      },
      {
        id: "intro-logo-placeholder",
        type: "text",
        name: "Logo Placeholder",
        display: { from: 500, to: 3500 },
        details: {
          text: "YOUR LOGO",
          fontSize: 72,
          fontFamily: "Inter",
          fontWeight: 800,
          color: "#FFFFFF"
        }
      }
    ],
    customizableFields: [
      {
        id: "logoText",
        type: "text",
        label: "Logo Text",
        defaultValue: "YOUR LOGO",
        targetProperty: "details.text",
        targetItemId: "intro-logo-placeholder"
      },
      {
        id: "bgColor",
        type: "color",
        label: "Background",
        defaultValue: "#1a1a1a",
        targetProperty: "details.backgroundColor",
        targetItemId: "intro-logo-bg"
      }
    ],
    tags: ["logo", "reveal", "professional"]
  },
  {
    id: "intro-glitch",
    name: "Glitch Intro",
    description: "Modern glitch effect intro",
    category: "intro",
    thumbnail: "/templates/intros/glitch.png",
    duration: 3000,
    trackItems: [
      {
        id: "intro-glitch-text",
        type: "text",
        name: "Title",
        display: { from: 0, to: 3000 },
        details: {
          text: "CHANNEL NAME",
          fontSize: 96,
          fontFamily: "Roboto Mono",
          fontWeight: 700,
          color: "#00FF00"
        }
      }
    ],
    customizableFields: [
      {
        id: "title",
        type: "text",
        label: "Title",
        defaultValue: "CHANNEL NAME",
        targetProperty: "details.text",
        targetItemId: "intro-glitch-text"
      },
      {
        id: "color",
        type: "color",
        label: "Text Color",
        defaultValue: "#00FF00",
        targetProperty: "details.color",
        targetItemId: "intro-glitch-text"
      }
    ],
    tags: ["glitch", "tech", "gaming"]
  }
];

// Outro Templates
export const OUTRO_TEMPLATES: ITemplate[] = [
  {
    id: "outro-subscribe",
    name: "Subscribe Endscreen",
    description: "YouTube-style subscribe end screen",
    category: "outro",
    thumbnail: "/templates/outros/subscribe.png",
    duration: 10000,
    trackItems: [
      {
        id: "outro-sub-bg",
        type: "image",
        name: "Background",
        display: { from: 0, to: 10000 },
        details: {
          backgroundColor: "#0F0F0F",
          width: 1920,
          height: 1080
        }
      },
      {
        id: "outro-sub-title",
        type: "text",
        name: "Thanks Text",
        display: { from: 0, to: 10000 },
        details: {
          text: "Thanks for watching!",
          fontSize: 64,
          fontFamily: "Inter",
          fontWeight: 600,
          color: "#FFFFFF"
        }
      },
      {
        id: "outro-sub-cta",
        type: "text",
        name: "Subscribe CTA",
        display: { from: 1000, to: 10000 },
        details: {
          text: "SUBSCRIBE",
          fontSize: 32,
          fontFamily: "Inter",
          fontWeight: 700,
          color: "#FF0000",
          backgroundColor: "#FFFFFF",
          borderRadius: 25
        }
      }
    ],
    customizableFields: [
      {
        id: "thanksText",
        type: "text",
        label: "Thanks Message",
        defaultValue: "Thanks for watching!",
        targetProperty: "details.text",
        targetItemId: "outro-sub-title"
      }
    ],
    tags: ["youtube", "subscribe", "endscreen"]
  }
];

// Title Card Templates
export const TITLE_TEMPLATES: ITemplate[] = [
  {
    id: "title-chapter",
    name: "Chapter Title",
    description: "Clean chapter marker",
    category: "title",
    thumbnail: "/templates/titles/chapter.png",
    duration: 3000,
    trackItems: [
      {
        id: "title-chapter-num",
        type: "text",
        name: "Chapter Number",
        display: { from: 0, to: 3000 },
        details: {
          text: "CHAPTER 01",
          fontSize: 24,
          fontFamily: "Inter",
          fontWeight: 500,
          color: "#8B5CF6",
          letterSpacing: 4
        }
      },
      {
        id: "title-chapter-name",
        type: "text",
        name: "Chapter Name",
        display: { from: 200, to: 2800 },
        details: {
          text: "Introduction",
          fontSize: 72,
          fontFamily: "Inter",
          fontWeight: 700,
          color: "#FFFFFF"
        }
      }
    ],
    customizableFields: [
      {
        id: "chapterNum",
        type: "text",
        label: "Chapter Number",
        defaultValue: "CHAPTER 01",
        targetProperty: "details.text",
        targetItemId: "title-chapter-num"
      },
      {
        id: "chapterName",
        type: "text",
        label: "Chapter Name",
        defaultValue: "Introduction",
        targetProperty: "details.text",
        targetItemId: "title-chapter-name"
      }
    ],
    tags: ["chapter", "title", "educational"]
  }
];

// Social Media Templates
export const SOCIAL_TEMPLATES: ITemplate[] = [
  {
    id: "social-follow",
    name: "Follow Me",
    description: "Social media follow prompt",
    category: "social",
    thumbnail: "/templates/social/follow.png",
    duration: 4000,
    trackItems: [
      {
        id: "social-follow-text",
        type: "text",
        name: "Follow Text",
        display: { from: 0, to: 4000 },
        details: {
          text: "@username",
          fontSize: 48,
          fontFamily: "Inter",
          fontWeight: 600,
          color: "#FFFFFF"
        }
      }
    ],
    customizableFields: [
      {
        id: "username",
        type: "text",
        label: "Username",
        defaultValue: "@username",
        targetProperty: "details.text",
        targetItemId: "social-follow-text"
      }
    ],
    tags: ["social", "instagram", "twitter"]
  }
];

// All templates combined
export const ALL_TEMPLATES: ITemplate[] = [
  ...LOWER_THIRD_TEMPLATES,
  ...INTRO_TEMPLATES,
  ...OUTRO_TEMPLATES,
  ...TITLE_TEMPLATES,
  ...SOCIAL_TEMPLATES
];

// Get templates by category
export const getTemplatesByCategory = (category: TemplateCategory): ITemplate[] => {
  return ALL_TEMPLATES.filter((t) => t.category === category);
};

// Search templates
export const searchTemplates = (query: string): ITemplate[] => {
  const lowerQuery = query.toLowerCase();
  return ALL_TEMPLATES.filter(
    (t) =>
      t.name.toLowerCase().includes(lowerQuery) ||
      t.description?.toLowerCase().includes(lowerQuery) ||
      t.tags?.some((tag) => tag.toLowerCase().includes(lowerQuery))
  );
};
