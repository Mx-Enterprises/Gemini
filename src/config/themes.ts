import { Briefcase, Scale, Landmark, BookOpen, GraduationCap, Library, GitMerge, Lightbulb } from 'lucide-react';

export const MODULE_THEMES = {
  business: {
    text: 'text-emerald-500',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
    icon: Briefcase,
    label: 'Business Suite'
  },
  tax: {
    text: 'text-amber-500',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/20',
    icon: Landmark,
    label: 'Tax Optimization'
  },
  legal: {
    text: 'text-slate-400',
    bg: 'bg-slate-500/10',
    border: 'border-slate-500/20',
    icon: Scale,
    label: 'Legal Counsel'
  },
  nexus: {
    text: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
    border: 'border-cyan-500/20',
    icon: BookOpen,
    label: 'Knowledge Nexus'
  },
  curriculum: {
    text: 'text-violet-400',
    bg: 'bg-violet-500/10',
    border: 'border-violet-500/20',
    icon: GraduationCap,
    label: 'Zero-to-Hero'
  },
  resources: {
    text: 'text-rose-400',
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/20',
    icon: Library,
    label: 'Resource Curation'
  },
  synthesis: {
    text: 'text-indigo-400',
    bg: 'bg-indigo-500/10',
    border: 'border-indigo-500/20',
    icon: GitMerge,
    label: 'Bias-Free Synthesis'
  },
  principles: {
    text: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/20',
    icon: Lightbulb,
    label: 'First Principles'
  }
};
