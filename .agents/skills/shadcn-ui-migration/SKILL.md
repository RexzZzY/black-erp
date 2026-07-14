---
name: shadcn-ui-migration
description: Guidelines for migrating the Ceylon Rasa ERP design system to shadcn UI and Tailwind CSS v4, including dark mode support.
---

# Shadcn UI & Tailwind CSS v4 Migration Skill

This guide outlines how to integrate shadcn UI into a Next.js application that uses Tailwind CSS v4.

## Setup Requirements

### 1. Initialize shadcn UI
Since the project uses Tailwind CSS v4, the initialization command will detect it and add configuration to the main CSS file using the `@theme` directive:
```bash
npx shadcn@latest init
```

During initialization, configure:
- **Style**: Default
- **Base color**: Slate or Zinc
- **CSS variables**: Yes

### 2. Next.js Dark Mode Toggle Setup
To support dark mode in Next.js App Router, we use `next-themes`.

1. Install `next-themes`:
   ```bash
   npm install next-themes
   ```

2. Create a theme provider component (`src/components/theme-provider.tsx`):
   ```tsx
   "use client"

   import * as React from "react"
   import { ThemeProvider as NextThemesProvider } from "next-themes"

   export function ThemeProvider({
     children,
     ...props
   }: React.ComponentProps<typeof NextThemesProvider>) {
     return <NextThemesProvider {...props}>{children}</NextThemesProvider>
   }
   ```

3. Wrap the root layout (`src/app/layout.tsx`) with the provider:
   ```tsx
   import { ThemeProvider } from "@/components/theme-provider"

   export default function RootLayout({ children }) {
     return (
       <html lang="en" suppressHydrationWarning>
         <body>
           <ThemeProvider
             attribute="class"
             defaultTheme="system"
             enableSystem
             disableTransitionOnChange
           >
             {children}
           </ThemeProvider>
         </body>
       </html>
     )
   }
   ```
   Note the `suppressHydrationWarning` on `<html>` to avoid hydration mismatches due to `next-themes` reading the user theme preference before rendering.

4. Create a Mode Toggle Component:
   ```tsx
   "use client"

   import * as React from "react"
   import { Moon, Sun } from "lucide-react"
   import { useTheme } from "next-themes"
   import { Button } from "@/components/ui/button"

   export function ModeToggle() {
     const { theme, setTheme } = useTheme()

     return (
       <Button
         variant="outline"
         size="icon"
         onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
       >
         <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
         <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
         <span className="sr-only">Toggle theme</span>
       </Button>
     )
   }
   ```

## Component Migration Guidelines

1. **Replace Inline Styles**: Move inline CSS layout/color definitions to Tailwind CSS utility classes.
2. **Use Semantic Components**:
   - Navigation: Use shadcn Sidebar or layout utilities.
   - Forms & Input: Use `src/components/ui/input.tsx`, `button.tsx`, `form.tsx`, etc.
   - Tables: Use `src/components/ui/table.tsx` instead of native table styling.
   - Dialogs & Cards: Use `src/components/ui/dialog.tsx` and `src/components/ui/card.tsx`.
3. **Typography**: Ensure we utilize standard shadcn UI fonts and styles while maintaining a clean, premium visual design.
