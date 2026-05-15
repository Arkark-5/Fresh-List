/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, type FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Plus, Trash2, Check, X, ChevronDown, ChevronUp, ShoppingBasket, LogOut, LogIn, User, AlertCircle, Settings, ArrowLeft, Pencil, Save } from "lucide-react";
import { supabase, isSupabaseConfigured } from "./lib/supabase";
import type { Session } from "@supabase/supabase-js";

interface GroceryItem {
  id: string;
  name: string;
  note: string;
  completed: boolean;
  user_id: string;
  created_at: string;
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");
  const [currentView, setCurrentView] = useState<"list" | "settings">("list");
  const [actionError, setActionError] = useState("");
  
  const [newItemName, setNewItemName] = useState("");
  const [newItemNote, setNewItemNote] = useState("");
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editNote, setEditNote] = useState("");

  // Auth Listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (!session) setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch Items & Subscription
  useEffect(() => {
    if (!session) return;

    fetchItems();

    // Subscribe to changes
    const channel = supabase
      .channel('public:grocery_items')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'grocery_items' }, () => {
        fetchItems();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session]);

  const fetchItems = async () => {
    if (!session) return;
    try {
      const { data, error } = await supabase
        .from('grocery_items')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching items:', error);
        setActionError(`Fetch failed: ${error.message}`);
      } else {
        setItems(data || []);
      }
    } catch (err: any) {
      console.error('Fetch exception:', err);
    } finally {
      setLoading(false);
    }
  };

  const addItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim() || !session) return;

    const { error } = await supabase
      .from('grocery_items')
      .insert([
        {
          name: newItemName.trim(),
          note: newItemNote.trim(),
          completed: false,
          user_id: session.user.id
        },
      ]);

    if (error) {
      console.error('Error adding item:', error);
    } else {
      setNewItemName("");
      setNewItemNote("");
      setIsNoteOpen(false);
      inputRef.current?.focus();
    }
  };

  const toggleComplete = async (item: GroceryItem) => {
    // Optimistic UI update could be added for better perceived speed
    const { error } = await supabase
      .from('grocery_items')
      .update({ completed: !item.completed })
      .eq('id', item.id);

    if (error) console.error('Error toggling item:', error);
  };

  const startEditing = (item: GroceryItem) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditNote(item.note);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditName("");
    setEditNote("");
  };

  const saveEdit = async (id: string) => {
    if (!editName.trim()) return;

    const { error } = await supabase
      .from('grocery_items')
      .update({ 
        name: editName.trim(), 
        note: editNote.trim() 
      })
      .eq('id', id);

    if (error) {
      console.error('Error updating item:', error);
    } else {
      setEditingId(null);
    }
  };

  const deleteItem = async (id: string) => {
    if (!session) return;
    setActionError("");
    const { error } = await supabase
      .from('grocery_items')
      .delete()
      .eq('id', id)
      .eq('user_id', session.user.id);

    if (error) {
      console.error('Error deleting item:', error);
      setActionError(`Delete failed: ${error.message}`);
    }
  };

  const clearCompleted = async () => {
    if (!session || items.length === 0) return;
    setLoading(true);
    setActionError("");

    try {
      const { data: records, error: fetchError } = await supabase
        .from('grocery_items')
        .select('id')
        .eq('completed', true)
        .eq('user_id', session.user.id);

      if (fetchError) throw fetchError;
      
      const ids = records?.map(r => r.id) || [];
      if (ids.length === 0) {
        setLoading(false);
        return;
      }

      const { error: deleteError } = await supabase
        .from('grocery_items')
        .delete()
        .in('id', ids);

      if (deleteError) {
        throw deleteError;
      } else {
        setItems(prev => prev.filter(i => !i.completed));
      }
    } catch (err: any) {
      console.error('Clear Completed Error:', err);
      setActionError(`Clear failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };


  const clearAllItems = async () => {
    if (!session || items.length === 0) return;
    
    setLoading(true);
    setActionError("");

    try {
      const { error } = await supabase
        .from('grocery_items')
        .delete()
        .eq('user_id', session.user.id);

      if (error) {
        throw error;
      } else {
        setItems([]);
      }
    } catch (err: any) {
      console.error('Clear All Error:', err);
      setActionError(`Clear all failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const seedSampleData = async () => {
    if (!session) return;
    setLoading(true);
    setActionError("");
    try {
      const samples = [
        { name: "Whole Milk", note: "2 Gallons", completed: false, user_id: session.user.id },
        { name: "Farm Fresh Eggs", note: "Large dozen", completed: false, user_id: session.user.id },
        { name: "Organic Bananas", note: "1 bunch", completed: false, user_id: session.user.id },
        { name: "Whole Wheat Bread", note: "Freshly baked", completed: false, user_id: session.user.id },
        { name: "Avocados", note: "3 ripe ones", completed: true, user_id: session.user.id },
      ];

      const { error } = await supabase
        .from('grocery_items')
        .insert(samples);

      if (error) {
        console.error('Error seeding data:', error);
        setActionError(`Failed to add samples: ${error.message}`);
      } else {
        await fetchItems();
      }
    } catch (err: any) {
      setActionError(`Seeding exception: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");
    setLoading(true);

    if (authMode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email: authEmail,
        password: authPassword,
        options: {
          emailRedirectTo: window.location.origin,
        },
      });
      if (error) {
        setAuthError(error.message);
      } else if (data.user && data.session) {
        setAuthSuccess("Account created and logged in!");
      } else {
        setAuthSuccess("Check your email for a confirmation link!");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: authEmail,
        password: authPassword,
      });
      if (error) setAuthError(error.message);
    }
    setLoading(false);
  };

  const handleSignOut = () => {
    supabase.auth.signOut();
    setCurrentView("list");
  };

  const completedCount = items.filter(i => i.completed).length;

  if (!session) {
    return (
      <div className="min-h-screen bg-brand-bg px-4 py-12 flex items-center justify-center">
        <div className="w-full max-w-sm bg-white rounded-3xl p-8 shadow-xl border border-slate-100">
          <div className="flex flex-col items-center mb-8">
            <div className="bg-brand-primary p-4 rounded-2xl shadow-lg shadow-brand-primary/20 mb-4">
              <ShoppingBasket className="text-white" size={32} />
            </div>
            <h1 className="text-2xl font-bold text-slate-800">Welcome to FreshList</h1>
            <p className="text-slate-500 text-sm">Family Grocery Synchronization</p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            {!isSupabaseConfigured() && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 mb-4">
                <AlertCircle className="text-amber-500 shrink-0 mt-0.5" size={18} />
                <div className="text-xs text-amber-800 leading-relaxed">
                  <p className="font-bold mb-1">Configuration Needed</p>
                  Please add your Supabase URL and Key in the <b>Settings</b> menu to enable family sync.
                </div>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 px-1">Email</label>
              <input 
                type="email" 
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-medium"
                placeholder="family@example.com"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 px-1">Password</label>
              <input 
                type="password" 
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-medium"
                placeholder="••••••••"
                required
              />
            </div>

            {authError && <p className="text-rose-500 text-xs font-semibold px-1 bg-rose-50 p-2 rounded-lg">{authError}</p>}
            {authSuccess && <p className="text-emerald-600 text-xs font-semibold px-1 bg-emerald-50 p-2 rounded-lg">{authSuccess}</p>}

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-brand-primary text-white py-4 rounded-2xl font-bold hover:scale-[1.02] active:scale-95 transition-all shadow-lg shadow-brand-primary/30 flex items-center justify-center gap-2"
            >
              {loading ? "Please wait..." : authMode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 flex justify-center gap-2 text-sm text-slate-500">
            <span>{authMode === "login" ? "New family member?" : "Already have an account?"}</span>
            <button 
              onClick={() => {
                setAuthMode(authMode === "login" ? "signup" : "login");
                setAuthError("");
                setAuthSuccess("");
              }}
              className="text-brand-primary font-bold hover:underline"
            >
              {authMode === "login" ? "Join now" : "Go to login"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (currentView === "settings") {
    return (
      <div className="min-h-screen bg-brand-bg px-4 py-8 md:py-12 flex justify-center">
        <div className="w-full max-w-md flex flex-col gap-6">
          <header className="flex items-center gap-4">
            <button 
              onClick={() => setCurrentView("list")}
              className="p-2 -ml-2 text-slate-400 hover:text-slate-600 hover:bg-white rounded-xl transition-all"
            >
              <ArrowLeft size={24} />
            </button>
            <h1 className="text-2xl font-bold tracking-tight text-slate-800">Settings</h1>
          </header>

          <div className="space-y-6">
            {/* Security Notice */}
            <section className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">Account</h2>
              <button 
                onClick={handleSignOut}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-rose-50 text-rose-600 font-bold rounded-2xl hover:bg-rose-100 transition-all border border-rose-100"
              >
                <LogOut size={18} />
                Sign Out
              </button>
            </section>

            {/* Storage Actions */}
            <section className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">Management</h2>
              
              {actionError && (
                <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-xl flex items-center gap-2 text-rose-600 text-xs font-bold">
                  <AlertCircle size={14} />
                  {actionError}
                </div>
              )}

              <div className="space-y-3">
                <button 
                  onClick={clearCompleted}
                  disabled={loading || completedCount === 0}
                  className="w-full flex items-center justify-between py-4 px-4 bg-slate-50 text-slate-700 font-bold rounded-2xl hover:bg-slate-100 transition-all disabled:opacity-50"
                >
                  <span className="text-sm">Clear Completed Items</span>
                  <span className="bg-white px-2 py-0.5 rounded-lg text-[10px] border border-slate-200">{completedCount}</span>
                </button>

                <button 
                  onClick={clearAllItems}
                  disabled={loading || items.length === 0}
                  className="w-full flex items-center justify-between py-4 px-4 bg-rose-50/50 text-rose-700 font-bold rounded-2xl hover:bg-rose-100 transition-all disabled:opacity-50"
                >
                  <span className="text-sm">Clear Entire List</span>
                  <span className="bg-white px-2 py-0.5 rounded-lg text-[10px] border border-rose-200">{items.length}</span>
                </button>

              </div>
            </section>

            {/* App Info */}
            <section className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
              <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-4">About FreshList</h2>
              <div className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Version</span>
                  <span className="font-bold text-slate-800">1.2.0</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Sync Status</span>
                  <span className="flex items-center gap-1.5 text-emerald-600 font-bold">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Cloud Synced
                  </span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-bg px-4 py-8 md:py-12 flex justify-center">
      <div className="w-full max-w-md flex flex-col gap-8">
        
        {/* Header */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-brand-primary p-2 rounded-xl shadow-lg shadow-brand-primary/20">
              <ShoppingBasket className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-800">FreshList</h1>
              <p className="text-xs text-slate-500 font-medium">{items.length} items • {completedCount} in cart</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setCurrentView("settings")}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-white rounded-xl transition-all"
              title="Settings"
            >
              <Settings size={20} />
            </button>
          </div>
        </header>

        {/* Input System */}
        <div className="space-y-4">
          <form onSubmit={addItem} className="relative bg-white rounded-2xl shadow-sm border border-slate-200 p-2 focus-within:ring-2 focus-within:ring-brand-primary/20 transition-all">
            <div className="flex items-center gap-1.5 p-1">
              <input
                ref={inputRef}
                type="text"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="Add to list..."
                className="flex-1 min-w-0 px-3 py-3 text-lg font-medium outline-none placeholder:text-slate-300"
              />
              <div className="flex items-center gap-1.5 pr-1">
                <button
                  type="button"
                  onClick={() => setIsNoteOpen(!isNoteOpen)}
                  className={`flex-shrink-0 p-3 rounded-xl transition-colors ${isNoteOpen ? 'bg-slate-100 text-slate-600' : 'text-slate-400 hover:text-slate-600'}`}
                  title="Add Notes"
                >
                  {isNoteOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </button>
                <button
                  type="submit"
                  className="flex-shrink-0 bg-brand-primary text-white p-3 rounded-xl hover:scale-105 active:scale-95 transition-all shadow-md shadow-brand-primary/30"
                >
                  <Plus size={24} />
                </button>
              </div>
            </div>

            <AnimatePresence>
              {isNoteOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="p-2 pt-0">
                    <textarea
                      value={newItemNote}
                      onChange={(e) => setNewItemNote(e.target.value)}
                      placeholder="Optional note (e.g. 2 large packs)"
                      className="w-full bg-slate-50 rounded-xl px-4 py-3 text-sm outline-none resize-none min-h-[80px]"
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </div>

        {/* Item List */}
        <div className="space-y-3 pb-24">
          {actionError && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-100 rounded-xl flex items-center gap-2 text-rose-600 text-xs font-bold animate-pulse">
              <AlertCircle size={14} />
              {actionError}
            </div>
          )}
          {loading && items.length === 0 ? (
             <div className="flex justify-center py-12">
               <div className="w-8 h-8 border-4 border-brand-primary/20 border-t-brand-primary rounded-full animate-spin" />
             </div>
          ) : items.length === 0 ? (
            <div className="text-center py-16 bg-white/50 rounded-3xl border border-dashed border-slate-300">
              <ShoppingBasket size={48} className="mx-auto text-slate-200 mb-4" />
              <p className="text-slate-400 font-medium mb-4">Synced family list is empty</p>
              
              {actionError && (
                <div className="mx-8 mb-4 p-3 bg-rose-50 border border-rose-100 rounded-xl flex items-center gap-2 text-rose-600 text-xs font-bold">
                  <AlertCircle size={14} />
                  {actionError}
                </div>
              )}

              <button 
                onClick={seedSampleData}
                disabled={loading}
                className="text-xs font-bold bg-white text-brand-primary py-3 px-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-all active:scale-95 disabled:opacity-50"
              >
                {loading ? "Adding..." : "Add Sample Groceries"}
              </button>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`group bg-white rounded-2xl border transition-all ${
                    item.completed 
                      ? 'border-transparent shadow-none bg-slate-50/50' 
                      : 'border-slate-100 shadow-sm'
                  }`}
                >
                  <div className="flex items-start gap-1 p-1">
                    {/* Done Checkbox */}
                    <button
                      onClick={() => toggleComplete(item)}
                      className={`touch-target transition-all rounded-xl ${
                        item.completed 
                        ? 'text-brand-primary' 
                        : 'text-slate-300 hover:text-slate-400'
                      }`}
                    >
                      <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all ${
                        item.completed 
                        ? 'bg-brand-primary border-brand-primary' 
                        : 'border-slate-200'
                      }`}>
                        {item.completed && <Check size={16} className="text-white" strokeWidth={3} />}
                      </div>
                    </button>

                    {/* Content */}
                    <div className="flex-1 py-3 px-2 min-w-0" onClick={() => !editingId && toggleComplete(item)}>
                      {editingId === item.id ? (
                        <div className="space-y-3 pr-2" onClick={(e) => e.stopPropagation()}>
                          <input
                            autoFocus
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-bold outline-none ring-2 ring-brand-primary/20"
                            placeholder="Item name"
                          />
                          <textarea
                            value={editNote}
                            onChange={(e) => setEditNote(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none resize-none min-h-[60px]"
                            placeholder="Note (optional)"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => saveEdit(item.id)}
                              className="flex-1 bg-brand-primary text-white py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md transition-all active:scale-95"
                            >
                              <Save size={14} />
                              Save
                            </button>
                            <button
                              onClick={cancelEditing}
                              className="px-4 py-2 bg-slate-100 text-slate-500 rounded-xl text-xs font-bold hover:bg-slate-200 transition-all active:scale-95"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <h3 className={`text-base font-semibold transition-all truncate ${
                            item.completed 
                              ? 'text-slate-400 line-through' 
                              : 'text-slate-800'
                          }`}>
                            {item.name}
                          </h3>
                          {item.note && (
                            <p className={`text-xs mt-0.5 transition-all line-clamp-2 ${
                              item.completed 
                                ? 'text-slate-300' 
                                : 'text-slate-500 font-medium whitespace-pre-wrap'
                            }`}>
                              {item.note}
                            </p>
                          )}
                        </>
                      )}
                    </div>

                    {/* Actions */}
                    {!editingId && (
                      <div className="flex pr-1">
                        <button
                          onClick={() => startEditing(item)}
                          className={`touch-target transition-colors p-2 ${
                            item.completed ? 'text-slate-200 cursor-not-allowed' : 'text-slate-300 hover:text-slate-500'
                          }`}
                          disabled={item.completed}
                        >
                          <Pencil size={18} />
                        </button>
                        <button
                          onClick={() => deleteItem(item.id)}
                          className="touch-target text-slate-300 hover:text-rose-500 transition-colors p-2"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>
      
      <div className="fixed bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-brand-bg to-transparent pointer-events-none" />

    </div>
  );
}


