export type TemplateCategory =
  | "intro"
  | "outro"
  | "lower-third"
  | "title"
  | "transition"
  | "overlay"
  | "social"
  | "call-to-action";

export type CustomizableFieldType = "text" | "color" | "image" | "font" | "number";

export interface ICustomizableField {
  id: string;
  type: CustomizableFieldType;
  label: string;
  defaultValue: string | number;
  targetProperty: string;
  targetItemId: string;
  options?: {
    min?: number;
    max?: number;
    step?: number;
    choices?: string[];
  };
}

export interface ITemplateAnimation {
  property: string;
  from: number | string;
  to: number | string;
  duration: number;
  delay?: number;
  easing?: string;
}

// Simplified track item type for templates (expanded at runtime)
export interface ITemplateTrackItem {
  id: string;
  type: string;
  name: string;
  display: { from: number; to: number };
  details: Record<string, any>;
}

export interface ITemplate {
  id: string;
  name: string;
  description?: string;
  category: TemplateCategory;
  thumbnail: string;
  previewUrl?: string;
  duration: number; // in milliseconds
  trackItems: ITemplateTrackItem[];
  customizableFields: ICustomizableField[];
  animations?: ITemplateAnimation[];
  tags?: string[];
  isPremium?: boolean;
}

export interface ITemplateGroup {
  category: TemplateCategory;
  label: string;
  description: string;
  icon: string;
  templates: ITemplate[];
}

// Helper function to generate unique IDs for template items
export const generateTemplateItemId = (templateId: string, index: number) =>
  `${templateId}_item_${index}_${Date.now()}`;

// Template category metadata
export const TEMPLATE_CATEGORIES: Record<TemplateCategory, { label: string; description: string }> = {
  intro: {
    label: "Intros",
    description: "Opening sequences and title animations"
  },
  outro: {
    label: "Outros",
    description: "End screens and closing sequences"
  },
  "lower-third": {
    label: "Lower Thirds",
    description: "Name titles and info overlays"
  },
  title: {
    label: "Titles",
    description: "Chapter markers and text cards"
  },
  transition: {
    label: "Transitions",
    description: "Scene change animations"
  },
  overlay: {
    label: "Overlays",
    description: "Decorative elements and frames"
  },
  social: {
    label: "Social Media",
    description: "Subscribe, like, and follow animations"
  },
  "call-to-action": {
    label: "Call to Action",
    description: "Buttons and interactive elements"
  }
};
