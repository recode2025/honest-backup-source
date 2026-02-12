# Design Specifications

## Color Palette

### Primary Colors
- **Brand Blue**: `#2563EB` (Tailwind `blue-600`) - Used for primary buttons, active states, and key highlights.
- **Brand Dark**: `#0F172A` (Tailwind `slate-900`) - Used for backgrounds, navbar (transparent/solid), and footer.

### Neutral Colors
- **White**: `#FFFFFF` - Card backgrounds, text on dark backgrounds.
- **Light Gray**: `#F8FAFC` (Tailwind `slate-50`) - Section backgrounds.
- **Border Gray**: `#E2E8F0` (Tailwind `slate-200`) - Borders and dividers.
- **Text Dark**: `#1E293B` (Tailwind `slate-800`) - Primary body text.
- **Text Light**: `#64748B` (Tailwind `slate-500`) - Secondary text.

## Typography

### Font Family
- **Sans-serif**: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif.

### Font Sizes
- **H1 (Hero)**: `4.5rem` (72px) / Mobile: `3rem` (48px)
- **H2 (Section Title)**: `2.25rem` (36px)
- **H3 (Card Title)**: `1.25rem` (20px)
- **Body**: `1rem` (16px)
- **Small**: `0.875rem` (14px)

## Spacing & Layout

- **Container Width**: `max-w-7xl` (1280px)
- **Section Padding**: `py-24` (96px)
- **Card Padding**: `p-8` (32px)
- **Grid Gap**: `gap-8` (32px)

## Components

### Navbar
- **Height**: `h-20` (80px)
- **Background**: Glassmorphism (`bg-slate-900/80 backdrop-blur-md`) or Solid White (`bg-white`) depending on scroll/page.
- **Text**: White on dark, Dark on light.

### Footer
- **Background**: `#0F172A` (Slate 900)
- **Text**: White / Gray-400

### Cards
- **Background**: White
- **Shadow**: `shadow-xl`
- **Border**: `border border-slate-100`
- **Radius**: `rounded-2xl`
