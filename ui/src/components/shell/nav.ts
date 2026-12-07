import {
  Activity,
  BarChart3,
  Boxes,
  Columns2,
  Database,
  FileSearch,
  FlaskConical,
  LayoutDashboard,
  ListChecks,
  MessageSquareText,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  step?: number;
  demo?: string;
  blurb: string;
}

export interface NavGroup {
  title: string;
  hint: string;
  items: NavItem[];
}

/** The sidebar follows the project flow: build the model, use it, prove it. */
export const NAV: NavGroup[] = [
  {
    title: "Start",
    hint: "",
    items: [{ href: "/", label: "Overview", icon: LayoutDashboard, blurb: "The whole flow on one page" }],
  },
  {
    title: "1 · Build the model",
    hint: "Weeks 1–5",
    items: [
      { href: "/data", label: "Training data", icon: Database, step: 1, blurb: "Open datasets, licences, generator, splits" },
      { href: "/training", label: "Model training", icon: FlaskConical, step: 2, blurb: "Pick the approach, fine-tune, promote" },
    ],
  },
  {
    title: "2 · Use the model",
    hint: "What a client sees",
    items: [
      { href: "/extract", label: "Read a document", icon: FileSearch, step: 3, demo: "Demo 1", blurb: "Upload a scan, watch fields fill in" },
      { href: "/batch", label: "Batch jobs", icon: Boxes, step: 4, blurb: "Many documents at once" },
      { href: "/review", label: "Review queue", icon: ListChecks, step: 5, demo: "Demo 3", blurb: "Humans fix low-confidence fields" },
      { href: "/notes", label: "Note review", icon: MessageSquareText, step: 6, blurb: "Does a note support the bill?" },
    ],
  },
  {
    title: "3 · Prove it",
    hint: "Week 6–7 sales demo",
    items: [
      { href: "/compare", label: "Side by side", icon: Columns2, step: 7, demo: "Demo 2", blurb: "Our model vs the frontier API" },
      { href: "/benchmark", label: "Benchmark report", icon: BarChart3, step: 8, demo: "Demo 4", blurb: "Accuracy, speed, cost" },
      { href: "/egress", label: "Zero egress", icon: ShieldCheck, step: 9, demo: "Demo 5", blurb: "Proof nothing leaves" },
    ],
  },
  {
    title: "System",
    hint: "",
    items: [{ href: "/system", label: "Models & health", icon: Activity, blurb: "Services, ports, keys, audit log" }],
  },
];

export const FLOW: NavItem[] = NAV.flatMap((g) => g.items).filter((i) => i.step);
