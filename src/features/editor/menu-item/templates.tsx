import { useState, useMemo } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Search,
  ChevronLeft,
  Play,
  Sparkles,
  LayoutTemplate,
  Type,
  Film,
  Share2,
  Layers
} from "lucide-react";
import {
  ALL_TEMPLATES,
  getTemplatesByCategory,
  searchTemplates
} from "../data/templates";
import {
  ITemplate,
  TemplateCategory,
  TEMPLATE_CATEGORIES
} from "../interfaces/templates";
import { dispatch } from "@designcombo/events";
import { ADD_ITEMS } from "@designcombo/state";
import { generateId } from "@designcombo/timeline";
import Draggable from "@/components/shared/draggable";

const CATEGORY_ICONS: Record<TemplateCategory, React.ReactNode> = {
  intro: <Film size={16} />,
  outro: <Film size={16} />,
  "lower-third": <Type size={16} />,
  title: <Type size={16} />,
  transition: <Layers size={16} />,
  overlay: <Layers size={16} />,
  social: <Share2 size={16} />,
  "call-to-action": <Sparkles size={16} />
};

interface TemplateCardProps {
  template: ITemplate;
  onClick: () => void;
}

const TemplateCard = ({ template, onClick }: TemplateCardProps) => {
  return (
    <div
      className="group relative cursor-pointer rounded-lg border border-border/50 bg-background/30 overflow-hidden transition-all hover:border-violet-500/50 hover:bg-background/50"
      onClick={onClick}
    >
      {/* Thumbnail */}
      <div className="aspect-video bg-gradient-to-br from-violet-500/20 to-purple-500/20 flex items-center justify-center">
        <LayoutTemplate size={32} className="text-violet-400/50" />
      </div>

      {/* Info */}
      <div className="p-2">
        <h4 className="text-xs font-medium text-foreground truncate">
          {template.name}
        </h4>
        <p className="text-[10px] text-muted-foreground truncate">
          {template.description}
        </p>
      </div>

      {/* Hover overlay */}
      <div className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button size="sm" variant="secondary" className="gap-1">
          <Play size={12} />
          Use
        </Button>
      </div>

      {/* Premium badge */}
      {template.isPremium && (
        <div className="absolute top-2 right-2 bg-amber-500 text-black text-[10px] font-bold px-1.5 py-0.5 rounded">
          PRO
        </div>
      )}
    </div>
  );
};

interface CategoryViewProps {
  category: TemplateCategory;
  onBack: () => void;
  onSelectTemplate: (template: ITemplate) => void;
}

const CategoryView = ({ category, onBack, onSelectTemplate }: CategoryViewProps) => {
  const templates = getTemplatesByCategory(category);
  const categoryInfo = TEMPLATE_CATEGORIES[category];

  return (
    <div className="flex flex-1 flex-col">
      {/* Header with back button */}
      <div className="flex items-center gap-2 h-12 px-4 border-b border-border/50">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onBack}
        >
          <ChevronLeft size={18} />
        </Button>
        <div>
          <h3 className="text-sm font-medium">{categoryInfo.label}</h3>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="grid grid-cols-2 gap-3 p-4">
          {templates.map((template) => (
            <Draggable
              key={template.id}
              data={{
                type: "template",
                template
              }}
            >
              <TemplateCard
                template={template}
                onClick={() => onSelectTemplate(template)}
              />
            </Draggable>
          ))}
        </div>
        {templates.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <LayoutTemplate size={48} className="mb-4 opacity-50" />
            <p className="text-sm">No templates in this category</p>
          </div>
        )}
      </ScrollArea>
    </div>
  );
};

const Templates = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory | null>(null);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return null;
    return searchTemplates(searchQuery);
  }, [searchQuery]);

  const handleSelectTemplate = (template: ITemplate) => {
    // Create track items from template with new IDs
    const trackItems = template.trackItems.map((item, index) => ({
      ...item,
      id: generateId()
    }));

    dispatch(ADD_ITEMS, {
      payload: {
        trackItems
      }
    });
  };

  // Show category view if selected
  if (selectedCategory) {
    return (
      <CategoryView
        category={selectedCategory}
        onBack={() => setSelectedCategory(null)}
        onSelectTemplate={handleSelectTemplate}
      />
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      {/* Header */}
      <div className="flex items-center gap-2 h-12 px-4 border-b border-border/50">
        <LayoutTemplate size={18} className="text-violet-400" />
        <h3 className="text-sm font-medium">Templates</h3>
      </div>

      {/* Search */}
      <div className="p-4 border-b border-border/50">
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search templates..."
            className="pl-9 h-9"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        {/* Search Results */}
        {searchResults ? (
          <div className="p-4">
            <h4 className="text-xs font-semibold text-muted-foreground mb-3">
              {searchResults.length} results for "{searchQuery}"
            </h4>
            <div className="grid grid-cols-2 gap-3">
              {searchResults.map((template) => (
                <Draggable
                  key={template.id}
                  data={{
                    type: "template",
                    template
                  }}
                >
                  <TemplateCard
                    template={template}
                    onClick={() => handleSelectTemplate(template)}
                  />
                </Draggable>
              ))}
            </div>
            {searchResults.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <Search size={32} className="mb-2 opacity-50" />
                <p className="text-sm">No templates found</p>
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 space-y-6">
            {/* Categories Grid */}
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground mb-3">
                Categories
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(TEMPLATE_CATEGORIES) as TemplateCategory[]).map(
                  (category) => {
                    const info = TEMPLATE_CATEGORIES[category];
                    const count = getTemplatesByCategory(category).length;
                    return (
                      <button
                        key={category}
                        onClick={() => setSelectedCategory(category)}
                        className="flex items-center gap-3 p-3 rounded-lg border border-border/50 bg-background/30 hover:bg-background/50 hover:border-violet-500/50 transition-all text-left"
                      >
                        <div className="flex items-center justify-center w-8 h-8 rounded-md bg-violet-500/20 text-violet-400">
                          {CATEGORY_ICONS[category]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">
                            {info.label}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {count} templates
                          </p>
                        </div>
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* Featured Templates */}
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground mb-3">
                Popular Templates
              </h4>
              <div className="grid grid-cols-2 gap-3">
                {ALL_TEMPLATES.slice(0, 4).map((template) => (
                  <Draggable
                    key={template.id}
                    data={{
                      type: "template",
                      template
                    }}
                  >
                    <TemplateCard
                      template={template}
                      onClick={() => handleSelectTemplate(template)}
                    />
                  </Draggable>
                ))}
              </div>
            </div>
          </div>
        )}
      </ScrollArea>
    </div>
  );
};

export default Templates;
