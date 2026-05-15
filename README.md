# FreshList - Family Grocery Sychronization

FreshList is a polished, mobile-optimized grocery list application designed for families who need to coordinate their shopping in real-time. Built with a focus on speed, simplicity, and a "thumb-friendly" interface.

## 🚀 Features

- **Real-time Sync**: Items update instantly across all family member devices.
- **Minimalist Design**: Clean, high-contrast UI built for readability in grocery aisles.
- **One-Handed Use**: Input and controls optimized for bottom-of-screen interaction.
- **Notes Support**: Add specific quantities or brands to any item.
- **Bulk Cleanup**: Easily clear completed items or reset the entire list.
- **Secure Auth**: Private family lists secured via Supabase Auth.

## 🛠️ Source Code Overview

The project is a modern React application powered by Vite.

### Key Directories & Files

- **`src/App.tsx`**: The heart of the application. Handles authentication state, CRUD logic, real-time subscriptions, and the main UI views (`list` and `settings`).
- **`src/lib/supabase.ts`**: Initializes the Supabase client and provides a helper function to check if environment variables are configured.
- **`src/index.css`**: Global styles, including Tailwind CSS integration and primary theme variables.
- **`SPEC.md`**: Detailed project specification, including the database schema and RLS policy requirements.

## 📦 Setting Up Supabase

To make this app functional, you need a Supabase project:

1. Create a table named `grocery_items` with the schema defined in `SPEC.md`.
2. Enable **Row Level Security (RLS)** on the table.
3. Add the RLS policies described in `SPEC.md` to ensure users only see their own data.
4. Enable **Realtime** for the `grocery_items` table in the Supabase Dashboard (Database -> Replication -> Realtime).
5. Copy your project URL and Anon Key into your environment variables.

## 🔐 Environment Variables

Create a `.env` file (or set these in your deployment environment):

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## 📂 Git Configuration (`.gitignore`)

The project includes a `.gitignore` file to ensure sensitive information and unnecessary build artifacts are not tracked by version control:

- **`node_modules/`**: Dependencies (installed via npm).
- **`dist/`**: Production build output.
- **`.env*`**: Secret environment variables (except `.env.example`).
- **`build/`, `coverage/`**: Temporary build or test artifacts.
- **`*.log`**: Debugging logs.
- **`.DS_Store`**: macOS system files.

## 📜 Development Scripts

- `npm run dev`: Starts the development server on port 3000.
- `npm run build`: Generates a production-ready build in the `dist/` folder.
- `npm run lint`: Checks for TypeScript errors.
