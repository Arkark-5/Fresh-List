# FreshList Project Specification

## Overview
FreshList is a minimalist, mobile-responsive grocery list application. It features real-time synchronization across devices (for the same user account), allowing for seamless family grocery management. The app focuses on one-handed use and simplicity.

## Tech Stack
- **Frontend Framework**: React 19 (Vite)
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion (`motion/react`)
- **Backend/Database**: Supabase (PostgreSQL + Auth + Real-time)
- **Icons**: Lucide React

## Core Functionality
1. **User Authentication**:
   - Email/Password signup and login via Supabase Auth.
   - Session persistence.
2. **Grocery Management**:
   - Create, Read, Update, and Delete grocery items.
   - Each item includes a name and an optional note.
   - Items can be marked as completed (crossing them out).
3. **Synchronization**:
   - Real-time updates via Supabase Postgres Changes subscription.
   - Data persists in Supabase, accessible from any device.
4. **Settings & Utilities**:
   - Clear all completed items.
   - Clear entire grocery list.
   - Seed sample data for testing.

## Database Schema (Supabase)

### Table: `grocery_items`
| Column | Type | Description |
|---|---|---|
| `id` | `uuid` | Primary Key, default `gen_random_uuid()` |
| `name` | `text` | Name of the grocery item (required) |
| `note` | `text` | Optional additional details |
| `completed` | `boolean` | Status of the item, default `false` |
| `user_id` | `uuid` | References `auth.users.id` |
| `created_at` | `timestamptz` | Timestamp of creation, default `now()` |

### Row Level Security (RLS)
The table must have RLS enabled with the following policies:
- **Enable read access for all users**: `auth.uid() = user_id`
- **Enable insert for authenticated users only**: `auth.uid() = user_id`
- **Enable update for users based on user_id**: `auth.uid() = user_id`
- **Enable delete for users based on user_id**: `auth.uid() = user_id`

## Environment Variables
- `VITE_SUPABASE_URL`: Your Supabase Project URL.
- `VITE_SUPABASE_ANON_KEY`: Your Supabase Anonymous API Key.

## Supabase Real-time Setup
Ensure the `grocery_items` table is added to the `supabase_realtime` publication in your Supabase dashboard to enable live updates across sessions.
