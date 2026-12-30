'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { 
  User, 
  Bookmark, 
  Bell, 
  Settings, 
  LogOut, 
  ArrowRight, 
  Check, 
  Edit3, 
  Shield, 
  Mail, 
  Calendar, 
  ExternalLink, 
  Trash2, 
  X,
  Compass,
  FileText,
  PlusCircle,
  Camera
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { ARTICLES } from '@/lib/data/articles';
import { CATEGORIES } from '@/lib/data/categories';
import { useAuth } from '@/context/AuthContext';
import MultiImageUploader from '@/components/MultiImageUploader';
import AudioRecorderUploader from '@/components/AudioRecorderUploader';

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoggedIn, signOut, openAuthModal, updateUserProfile, refreshUserProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Journalist Newsroom state
  const [myArticles, setMyArticles] = useState([]);
  const [loadingArticles, setLoadingArticles] = useState(false);
  const [editingJournalistArticle, setEditingJournalistArticle] = useState(null);
  const [journalistForm, setJournalistForm] = useState({
    title: '',
    subtitle: '',
    categorySlug: CATEGORIES[0]?.slug || 'national-security',
    excerpt: '',
    content: '',
    coverImage: '',
    galleryImages: [],
    authorAvatar: '',
    videoUrl: '',
    audioUrl: '',
    externalLink: '',
    region: 'West Africa',
    country: 'Nigeria'
  });
  const [newsroomFeedback, setNewsroomFeedback] = useState({ type: '', text: '' });

  // If Lady Dakore or any Admin visits /dashboard, take her straight to /admin
  useEffect(() => {
    if (user && (user.email?.toLowerCase() === 'ekpendudakore@gmail.com' || user.role === 'admin')) {
      router.replace('/admin');
    }
  }, [user, router]);

  useEffect(() => {
    if (user?.email) {
      refreshUserProfile?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.email]);

  // User Profile State initialized with auth context
  const [profile, setProfile] = useState({
    displayName: user?.displayName || user?.fullName || 'Reader Member',
    email: user?.email || '',
    role: user?.role || 'reader',
    joinedDate: user?.joinedDate || 'Recently Joined',
    bio: user?.bio || 'No bio added yet.',
    avatar: user?.avatar || ''
  });

  useEffect(() => {
    if (!user?.email) return;
    const rafId = requestAnimationFrame(() => {
      const displayName = user.displayName || user.fullName || 'Reader Member';
      const bio = user.bio || 'No bio added yet.';
      const avatar = user.avatar || '';

      setProfile({
        displayName,
        email: user.email,
        role: user.role || 'reader',
        joinedDate: user.joinedDate || 'Recently Joined',
        bio,
        avatar
      });

      try {
        localStorage.setItem(`pi_profile_${user.email.toLowerCase()}`, JSON.stringify({
          displayName,
          fullName: user.fullName || displayName,
          bio,
          avatar
        }));
      } catch (_) {}
    });
    return () => cancelAnimationFrame(rafId);
  }, [user]);

  const fetchMyArticles = async () => {
    if (!user?.email) return;
    setLoadingArticles(true);
    try {
      const res = await fetch('/api/articles');
      const data = await res.json();
      if (data?.success && Array.isArray(data.articles)) {
        const cleanEmail = user.email.toLowerCase();
        const mine = data.articles.filter(
          (a) => (a.authorEmail || a.author?.email || '').toLowerCase() === cleanEmail
        );
        setMyArticles(mine);
      }
    } catch (_) {}
    setLoadingArticles(false);
  };

  useEffect(() => {
    if (user?.role === 'journalist' && user?.email) {
      const rafId = requestAnimationFrame(() => fetchMyArticles());
      return () => cancelAnimationFrame(rafId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role, user?.email]);

  const handleFileUpload = async (file, onSuccess, fallbackAsDataUrl = false) => {
    if (!file) return;
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data?.success && data?.url) {
        onSuccess(data.url);
        return;
      }
    } catch (_) {}
    if (fallbackAsDataUrl) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) onSuccess(ev.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Clean, per-user Saved Articles (starts empty with no dummy articles)
  const [savedArticles, setSavedArticles] = useState([]);

  useEffect(() => {
    if (!user?.email) return;
    const loadSaved = () => {
      try {
        const userKey = `pi_saved_articles_${user.email.toLowerCase()}`;
        const stored = localStorage.getItem(userKey);
        if (stored) {
          setSavedArticles(JSON.parse(stored));
        } else {
          setSavedArticles([]);
        }
      } catch (_) {
        setSavedArticles([]);
      }
    };

    const rafId = requestAnimationFrame(loadSaved);
    window.addEventListener('pi_saved_articles_updated', loadSaved);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pi_saved_articles_updated', loadSaved);
    };
  }, [user?.email]);

  // Clean, per-user Notifications
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!user?.email) return;
    const rafId = requestAnimationFrame(() => {
      try {
        const notifKey = `pi_notifications_${user.email.toLowerCase()}`;
        const stored = localStorage.getItem(notifKey);
        if (stored) {
          setNotifications(JSON.parse(stored));
        } else {
          const initial = [
            {
              id: 'notif-welcome',
              title: 'Reader Account Verified',
              message: `Welcome to Public Intel Security Africa, ${user.displayName || user.fullName || 'Reader'}. Your verified access to 25 continental defense verticals is now active.`,
              time: 'Active',
              read: false
            }
          ];
          setNotifications(initial);
          localStorage.setItem(notifKey, JSON.stringify(initial));
        }
      } catch (_) {}
    });
    return () => cancelAnimationFrame(rafId);
  }, [user?.email, user?.displayName, user?.fullName]);

  const removeSaved = (id, e) => {
    e.stopPropagation();
    setSavedArticles(prev => {
      const next = prev.filter(item => item.id !== id && item.slug !== id);
      if (user?.email) {
        try {
          localStorage.setItem(`pi_saved_articles_${user.email.toLowerCase()}`, JSON.stringify(next));
          window.dispatchEvent(new Event('pi_saved_articles_updated'));
        } catch (_) {}
      }
      return next;
    });
  };

  const markAllRead = () => {
    setNotifications(prev => {
      const updated = prev.map(n => ({ ...n, read: true }));
      if (user?.email) {
        try {
          localStorage.setItem(`pi_notifications_${user.email.toLowerCase()}`, JSON.stringify(updated));
        } catch (_) {}
      }
      return updated;
    });
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    if (!user?.email) return;
    const res = await updateUserProfile?.({
      displayName: profile.displayName,
      fullName: profile.displayName,
      bio: profile.bio,
      avatar: profile.avatar || ''
    });
    if (res?.success) {
      setIsEditing(false);
      if (user?.role === 'journalist') {
        fetchMyArticles();
      }
      setStatusMessage('Profile updated and synced across all sections.');
      setTimeout(() => setStatusMessage(''), 4000);
    } else {
      setStatusMessage(res?.error || 'Failed to save profile. Please try again.');
      setTimeout(() => setStatusMessage(''), 4500);
    }
  };

  const handleJournalistSubmit = async (e) => {
    e.preventDefault();
    setNewsroomFeedback({ type: '', text: '' });
    if (!journalistForm.title.trim() || !journalistForm.excerpt.trim()) {
      setNewsroomFeedback({ type: 'error', text: 'Headline and executive brief are required.' });
      return;
    }

    const resolvedCoverImage = (journalistForm.coverImage || journalistForm.galleryImages?.[0] || '').trim();
    if (!resolvedCoverImage) {
      setNewsroomFeedback({ type: 'error', text: 'Please add a cover image before publishing this news article.' });
      return;
    }

    const chosenCat = CATEGORIES.find((c) => c.slug === journalistForm.categorySlug) || {
      name: 'National Security',
      slug: 'national-security'
    };
    const isEdit = Boolean(editingJournalistArticle);
    const slug = isEdit
      ? editingJournalistArticle.slug
      : journalistForm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `story-${Date.now()}`;

    const payload = {
      id: isEdit ? editingJournalistArticle.id : `art-${Date.now()}`,
      slug,
      title: journalistForm.title.trim(),
      subtitle: journalistForm.subtitle.trim(),
      excerpt: journalistForm.excerpt.trim(),
      content: (journalistForm.content || journalistForm.excerpt).trim(),
      categorySlug: chosenCat.slug,
      categoryName: chosenCat.name,
      authorEmail: user.email.toLowerCase(),
      actorEmail: user.email.toLowerCase(),
      isEdit,
      author: {
        name: profile.displayName || user.fullName || user.email,
        role: (profile.bio && profile.bio !== 'No bio added yet.' && profile.bio !== 'Reader Member') ? profile.bio : 'Verified Journalist',
        avatar: (journalistForm.authorAvatar || '').trim() || profile.avatar || user.avatar || '',
        email: user.email.toLowerCase()
      },
      coverImage: resolvedCoverImage,
      galleryImages: journalistForm.galleryImages || [],
      coverCaption: 'Public Intel Security Africa Verified Dispatch.',
      videoUrl: journalistForm.videoUrl || '',
      audioUrl: journalistForm.audioUrl || '',
      externalLink: journalistForm.externalLink || '',
      region: journalistForm.region || 'West Africa',
      country: journalistForm.country || 'Nigeria',
      readTime: `${Math.max(3, Math.ceil(((journalistForm.content || journalistForm.excerpt).split(' ').length) / 180))} min read`,
      publishedAt: isEdit ? editingJournalistArticle.publishedAt : new Date().toISOString(),
      isFeatured: true,
      isRealUpload: true,
      views: isEdit ? (editingJournalistArticle.views || 1) : 1,
      keyTakeaways: [journalistForm.excerpt.trim()]
    };

    try {
      const res = await fetch('/api/articles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data?.error || 'Failed to publish news.';
        setNewsroomFeedback({ type: 'error', text: msg });
        if (res.status === 409 || data?.duplicate) {
          window.alert(msg);
        }
        return;
      }
      setNewsroomFeedback({
        type: 'success',
        text: isEdit ? 'Your news article was updated successfully.' : 'Verified news published live!'
      });
      try {
        window.dispatchEvent(new CustomEvent('pisa_articles_updated', {
          detail: { articles: data.articles }
        }));
        if ('BroadcastChannel' in window) {
          const bc = new BroadcastChannel('pisa_articles_channel');
          bc.postMessage({ articles: data.articles });
          bc.close();
        }
      } catch (_) {}
      setEditingJournalistArticle(null);
      setJournalistForm({
        title: '',
        subtitle: '',
        categorySlug: CATEGORIES[0]?.slug || 'national-security',
        excerpt: '',
        content: '',
        coverImage: '',
        galleryImages: [],
        authorAvatar: '',
        videoUrl: '',
        audioUrl: '',
        externalLink: '',
        region: 'West Africa',
        country: 'Nigeria'
      });
      fetchMyArticles();
    } catch (err) {
      setNewsroomFeedback({ type: 'error', text: err?.message || 'Network error saving article.' });
    }
  };

  const handleDeleteMyArticle = async (art) => {
    if (!window.confirm(`Delete your article "${art.title}"?`)) return;
    try {
      const res = await fetch(
        `/api/articles?id=${encodeURIComponent(art.id)}&slug=${encodeURIComponent(art.slug)}&actorEmail=${encodeURIComponent(user.email)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        setNewsroomFeedback({ type: 'error', text: data?.error || 'Failed to delete article.' });
        return;
      }
      setNewsroomFeedback({ type: 'success', text: `Deleted "${art.title}".` });
      fetchMyArticles();
    } catch (err) {
      setNewsroomFeedback({ type: 'error', text: err?.message || 'Network error deleting article.' });
    }
  };

  if (!isLoggedIn || !user) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center py-16 px-4 bg-slate-50/50 dark:bg-slate-950">
        <div className="max-w-md w-full text-center space-y-4 p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center mx-auto">
            <User className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold font-serif text-slate-900 dark:text-white">Sign In to View Account</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Please sign in to access your reader profile, saved articles, and notifications.
          </p>
          <button
            onClick={() => openAuthModal('signin')}
            className="w-full py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs uppercase tracking-wider transition-colors shadow-sm"
          >
            Sign In Now
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 py-8 sm:py-12 px-3 sm:px-4 md:px-6 transition-colors">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        
        {/* Top Header */}
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white font-serif">
            My Account
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Manage your profile, saved stories, and preferences.
          </p>
        </div>

        {/* Dashboard Main Grid: Navigation Sidebar + Content View */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-start">
          
          {/* Left Navigation Sidebar */}
          <aside className="md:col-span-4 lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2 sm:p-3 shadow-xs space-y-1">
            <button
              onClick={() => setActiveTab('profile')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors text-left ${
                activeTab === 'profile'
                  ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 font-bold border border-amber-500/20'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <User className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>My Profile</span>
            </button>

            {user?.role === 'journalist' && (
              <button
                onClick={() => setActiveTab('journalist')}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors text-left ${
                  activeTab === 'journalist'
                    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 font-bold border border-amber-500/20'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Journalist Newsroom</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400">
                  {myArticles.length}
                </span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('saved')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors text-left ${
                activeTab === 'saved'
                  ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 font-bold border border-amber-500/20'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Bookmark className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Saved Articles</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {savedArticles.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('notifications')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors text-left ${
                activeTab === 'notifications'
                  ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 font-bold border border-amber-500/20'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Notifications</span>
              </div>
              {notifications.some(n => !n.read) && (
                <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors text-left ${
                activeTab === 'settings'
                  ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 font-bold border border-amber-500/20'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <Settings className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>Settings</span>
            </button>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => openAuthModal('signout')}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors text-left"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>

          {/* Right Main Content Area */}
          <main className="md:col-span-8 lg:col-span-9 space-y-6">
            
            {/* 1. MY PROFILE TAB (Exact Replica of User's specification) */}
            {activeTab === 'profile' && (
              <div className="space-y-6">
                
                {/* Welcome Card with Profile Photo or Initial Avatar */}
                {statusMessage && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    {statusMessage}
                  </div>
                )}
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xs flex items-center gap-4 sm:gap-6 transition-colors">
                  {profile.avatar ? (
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden shadow-md border-2 border-amber-500 shrink-0 bg-slate-900">
                      <img src={profile.avatar} alt={profile.displayName} className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-amber-500 to-amber-700 text-white flex items-center justify-center font-bold text-3xl sm:text-4xl shadow-md border-2 border-white dark:border-slate-800 shrink-0 uppercase">
                      {profile.displayName?.charAt(0) || user?.avatarInitial || 'U'}
                    </div>
                  )}

                  <div className="space-y-1 min-w-0">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white font-serif leading-snug">
                      Welcome back, {profile.displayName}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="font-mono text-slate-700 dark:text-slate-300">{profile.email}</span>
                      <span className="text-slate-400">•</span>
                      <span>Joined {profile.joinedDate}</span>
                    </p>
                  </div>
                </div>

                {/* Profile Information Section */}
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6 transition-colors">
                  <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        Profile Information
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                        Your personal details and account status.
                      </p>
                    </div>

                    <button
                      onClick={() => setIsEditing(true)}
                      className="px-3.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-400 font-bold text-xs uppercase tracking-wider border border-amber-300 dark:border-amber-800 flex items-center gap-1.5 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Details</span>
                    </button>
                  </div>

                  {/* Profile Fields Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Display Name
                      </label>
                      <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                        {profile.displayName}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Email Address
                      </label>
                      <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white font-mono">
                        {profile.email}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Account Role
                      </label>
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
                          <Check className="w-3 h-3" />
                          <span>{profile.role}</span>
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Bio
                      </label>
                      <p className="text-sm text-slate-600 dark:text-slate-400 italic">
                        {profile.bio}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Quick Action Cards: Reading List & Latest News */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  
                  {/* Reading List Card */}
                  <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 flex flex-col justify-between hover:border-amber-600 dark:hover:border-amber-500 transition-all">
                    <div>
                      <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 w-fit mb-3">
                        <Bookmark className="w-5 h-5" />
                      </div>
                      <h4 className="text-base font-bold text-slate-900 dark:text-white">
                        Reading List
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                        View the articles you&apos;ve saved to read later.
                      </p>
                    </div>

                    <button
                      onClick={() => setActiveTab('saved')}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 uppercase tracking-wider pt-2"
                    >
                      <span>Explore list</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Latest News Card */}
                  <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3 flex flex-col justify-between hover:border-amber-600 dark:hover:border-amber-500 transition-all">
                    <div>
                      <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 w-fit mb-3">
                        <Compass className="w-5 h-5" />
                      </div>
                      <h4 className="text-base font-bold text-slate-900 dark:text-white">
                        Latest News
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                        Discover breaking stories and featured articles.
                      </p>
                    </div>

                    <Link
                      href="/special-reports"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 uppercase tracking-wider pt-2"
                    >
                      <span>Browse news</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                </div>

              </div>
            )}

            {/* 2. JOURNALIST NEWSROOM TAB (Verified Journalists Only - Own Articles Only) */}
            {activeTab === 'journalist' && user?.role === 'journalist' && (
              <div className="space-y-6">
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <PlusCircle className="w-5 h-5 text-amber-600" />
                        <span>{editingJournalistArticle ? 'Edit Your Verified News Article' : 'Publish Verified News Article'}</span>
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Verified Journalist Desk: you can publish verified news and edit/delete only your own articles.
                      </p>
                    </div>
                    {editingJournalistArticle && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingJournalistArticle(null);
                          setJournalistForm({
                            title: '', subtitle: '', categorySlug: CATEGORIES[0]?.slug || 'national-security',
                            excerpt: '', content: '', coverImage: '', galleryImages: [], authorAvatar: '', videoUrl: '', audioUrl: '', externalLink: '',
                            region: 'West Africa', country: 'Nigeria'
                          });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  {newsroomFeedback.text && (
                    <div className={`p-3 rounded-xl text-xs font-bold ${
                      newsroomFeedback.type === 'error'
                        ? 'bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    }`}>
                      {newsroomFeedback.text}
                    </div>
                  )}

                  <form onSubmit={handleJournalistSubmit} className="space-y-4 text-xs">
                    {/* Chief Editor Section (Auto-assigned to logged-in Journalist; may choose section image or profile photo) */}
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <label className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                            Chief Editor / Author Profile Image
                          </label>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Chief Editor: <span className="font-bold text-slate-800 dark:text-slate-200">{profile.displayName || user?.fullName || user?.email}</span> (automatic)
                          </p>
                        </div>
                        {(profile.avatar || user?.avatar) && (
                          <button
                            type="button"
                            onClick={() => setJournalistForm((prev) => ({ ...prev, authorAvatar: profile.avatar || user?.avatar || '' }))}
                            className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-bold text-[11px] hover:bg-amber-200 transition-colors"
                          >
                            Use My Profile Picture
                          </button>
                        )}
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        {(journalistForm.authorAvatar || profile.avatar || user?.avatar) ? (
                          <img
                            src={journalistForm.authorAvatar || profile.avatar || user?.avatar}
                            alt={profile.displayName || 'Chief Editor'}
                            className="w-12 h-12 rounded-full object-cover border-2 border-amber-500 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-slate-900 border-2 border-amber-600/60 flex items-center justify-center text-amber-500 font-bold shrink-0">
                            {(profile.displayName || user?.fullName || 'J').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="flex-1 flex flex-col sm:flex-row gap-2">
                          <label className="cursor-pointer px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-amber-500 font-bold text-xs text-center shrink-0">
                            <span>Choose Image for Editor Section</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleFileUpload(e.target.files?.[0], (url) => setJournalistForm((prev) => ({ ...prev, authorAvatar: url })), true)}
                            />
                          </label>
                          <input
                            type="text"
                            placeholder="Or paste image URL for editor section..."
                            value={journalistForm.authorAvatar || ''}
                            onChange={(e) => setJournalistForm((prev) => ({ ...prev, authorAvatar: e.target.value }))}
                            className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="font-bold uppercase text-slate-600 dark:text-slate-300">Headline *</label>
                        <input
                          type="text"
                          required
                          value={journalistForm.title}
                          onChange={(e) => setJournalistForm(prev => ({ ...prev, title: e.target.value }))}
                          placeholder="Enter news headline..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-bold uppercase text-slate-600 dark:text-slate-300">Category *</label>
                        <select
                          value={journalistForm.categorySlug}
                          onChange={(e) => setJournalistForm(prev => ({ ...prev, categorySlug: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                        >
                          {CATEGORIES.map((cat) => (
                            <option key={cat.slug} value={cat.slug}>{cat.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold uppercase text-slate-600 dark:text-slate-300">Executive Brief / Excerpt *</label>
                      <textarea
                        required
                        rows={2}
                        value={journalistForm.excerpt}
                        onChange={(e) => setJournalistForm(prev => ({ ...prev, excerpt: e.target.value }))}
                        placeholder="Short summary of the verified dispatch..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold uppercase text-slate-600 dark:text-slate-300">Full Story Content</label>
                      <textarea
                        rows={5}
                        value={journalistForm.content}
                        onChange={(e) => setJournalistForm(prev => ({ ...prev, content: e.target.value }))}
                        placeholder="Write the full investigative report..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>

                    {/* Chief Editor Section (Auto-assigned to logged-in Journalist; may choose section image or profile photo) */}
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <label className="font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
                            Chief Editor / Author Profile Image
                          </label>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Chief Editor: <span className="font-bold text-slate-800 dark:text-slate-200">{profile.displayName || user?.fullName || user?.email}</span> (automatic)
                          </p>
                        </div>
                        {(profile.avatar || user?.avatar) && (
                          <button
                            type="button"
                            onClick={() => setJournalistForm((prev) => ({ ...prev, authorAvatar: profile.avatar || user?.avatar || '' }))}
                            className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800 font-bold text-[11px] hover:bg-amber-200 transition-colors"
                          >
                            Use My Profile Picture
                          </button>
                        )}
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        {(journalistForm.authorAvatar || profile.avatar || user?.avatar) ? (
                          <img
                            src={journalistForm.authorAvatar || profile.avatar || user?.avatar}
                            alt={profile.displayName || 'Chief Editor'}
                            className="w-12 h-12 rounded-full object-cover border-2 border-amber-500 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-slate-900 border-2 border-amber-600/60 flex items-center justify-center text-amber-500 font-bold shrink-0">
                            {(profile.displayName || user?.fullName || 'J').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="flex-1 flex flex-col sm:flex-row gap-2">
                          <label className="cursor-pointer px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-amber-500 font-bold text-xs text-center shrink-0">
                            <span>Choose Image for Editor Section</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleFileUpload(e.target.files?.[0], (url) => setJournalistForm((prev) => ({ ...prev, authorAvatar: url })), true)}
                            />
                          </label>
                          <input
                            type="text"
                            placeholder="Or paste image URL for editor section..."
                            value={journalistForm.authorAvatar || ''}
                            onChange={(e) => setJournalistForm((prev) => ({ ...prev, authorAvatar: e.target.value }))}
                            className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <MultiImageUploader
                        coverImage={journalistForm.coverImage}
                        galleryImages={journalistForm.galleryImages || []}
                        onChangeCover={(url) => setJournalistForm((prev) => ({ ...prev, coverImage: url }))}
                        onChangeGallery={(imgs) => setJournalistForm((prev) => ({ ...prev, galleryImages: imgs }))}
                        maxImages={10}
                      />

                      <div className="space-y-1">
                        <label className="font-bold uppercase text-slate-600 dark:text-slate-300">Reference / External Link</label>
                        <input
                          type="text"
                          value={journalistForm.externalLink}
                          onChange={(e) => setJournalistForm(prev => ({ ...prev, externalLink: e.target.value }))}
                          placeholder="https://source-link..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-bold uppercase text-slate-600 dark:text-slate-300">Video URL or Upload</label>
                        <input
                          type="text"
                          value={journalistForm.videoUrl}
                          onChange={(e) => setJournalistForm(prev => ({ ...prev, videoUrl: e.target.value }))}
                          placeholder="YouTube, Vimeo, MP4, or upload below"
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                        />
                        <input
                          type="file"
                          accept="video/*"
                          onChange={(e) => handleFileUpload(e.target.files?.[0], (url) => setJournalistForm(prev => ({ ...prev, videoUrl: url })))}
                          className="block w-full text-[11px] text-slate-500 pt-1"
                        />
                      </div>

                      <AudioRecorderUploader
                        audioUrl={journalistForm.audioUrl}
                        onChangeAudioUrl={(url) => setJournalistForm((prev) => ({ ...prev, audioUrl: url }))}
                        label="Audio Briefing / Voice Recording"
                      />
                    </div>

                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-bold uppercase tracking-wider"
                    >
                      {editingJournalistArticle ? 'Update My News Article' : 'Publish Verified News'}
                    </button>
                  </form>
                </div>

                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">
                    My Published News Articles ({myArticles.length})
                  </h4>
                  {loadingArticles ? (
                    <p className="text-xs text-slate-500">Loading your articles...</p>
                  ) : myArticles.length === 0 ? (
                    <p className="text-xs text-slate-500">You have not published any news articles yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {myArticles.map((art) => (
                        <div key={art.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">
                              {art.categoryName} • {new Date(art.publishedAt).toLocaleDateString()}
                            </span>
                            <Link href={`/article/${art.slug}`} className="block font-bold text-sm text-slate-900 dark:text-white hover:underline truncate">
                              {art.title}
                            </Link>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingJournalistArticle(art);
                                setJournalistForm({
                                  title: art.title || '',
                                  subtitle: art.subtitle || '',
                                  categorySlug: art.categorySlug || 'national-security',
                                  excerpt: art.excerpt || '',
                                  content: art.content || '',
                                  coverImage: art.coverImage || '',
                                  galleryImages: Array.isArray(art.galleryImages) ? art.galleryImages : [],
                                  authorAvatar: art.author?.avatar || profile.avatar || user?.avatar || '',
                                  videoUrl: art.videoUrl || '',
                                  audioUrl: art.audioUrl || '',
                                  externalLink: art.externalLink || '',
                                  region: art.region || 'West Africa',
                                  country: art.country || 'Nigeria'
                                });
                              }}
                              className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-bold"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMyArticle(art)}
                              className="px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 text-xs font-bold"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 2. SAVED ARTICLES TAB */}
            {activeTab === 'saved' && (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      Saved Reading List
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                      You have {savedArticles.length} articles saved in your offline reading queue.
                    </p>
                  </div>
                </div>

                {savedArticles.length === 0 ? (
                  <div className="text-center py-16 px-4 space-y-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto border border-amber-500/20">
                      <Bookmark className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-base font-bold text-slate-900 dark:text-white">Your Reading List is Pristine</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                        No dummy stories here. As you explore strategic dossiers across our 25 verticals, click the bookmark icon on any story to save it to your personal queue.
                      </p>
                    </div>
                    <Link
                      href="/special-reports"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-xs"
                    >
                      <span>Explore Live Intelligence</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {savedArticles.map((article) => (
                      <div
                        key={article.id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-amber-600 transition-colors"
                      >
                        <div className="space-y-1 min-w-0">
                          <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                            {article.categoryName} • {article.region}
                          </span>
                          <Link href={`/article/${article.slug}`}>
                            <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white hover:text-amber-700 transition-colors line-clamp-1">
                              {article.title}
                            </h4>
                          </Link>
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                            {article.excerpt}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Link
                            href={`/article/${article.slug}`}
                            className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1"
                          >
                            <span>Read</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                          <button
                            onClick={(e) => removeSaved(article.id, e)}
                            className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-400 hover:text-red-600 transition-colors"
                            title="Remove from saved"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 3. NOTIFICATIONS TAB */}
            {activeTab === 'notifications' && (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      Reader Notifications
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                      Security bulletins, threat advisories, and editorial updates.
                    </p>
                  </div>
                  <button
                    onClick={markAllRead}
                    className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline"
                  >
                    Mark all as read
                  </button>
                </div>

                <div className="space-y-3">
                  {notifications.map((item) => (
                    <div
                      key={item.id}
                      className={`p-4 rounded-xl border transition-colors ${
                        item.read 
                          ? 'bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800'
                          : 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            {!item.read && <span className="w-2 h-2 rounded-full bg-amber-600"></span>}
                            <span>{item.title}</span>
                          </h4>
                          <p className="text-xs text-slate-600 dark:text-slate-300">
                            {item.message}
                          </p>
                        </div>
                        <span className="text-[10px] text-slate-400 whitespace-nowrap">
                          {item.time}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. SETTINGS TAB */}
            {activeTab === 'settings' && (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6">
                <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Account Settings & Preferences
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Manage email alerts, reading modes, and account security.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        Breaking Intelligence Alerts
                      </h4>
                      <p className="text-xs text-slate-500">
                        Receive instant email notifications when high-priority bulletins are issued.
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-400 text-xs font-bold">
                      Enabled
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        Daily African Security Briefing
                      </h4>
                      <p className="text-xs text-slate-500">
                        Delivered every morning at 06:00 GMT with continuous telemetry updates.
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-400 text-xs font-bold">
                      Subscribed
                    </span>
                  </div>
                </div>
              </div>
            )}

          </main>
        </div>

      </div>

      {/* Edit Details Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Edit Profile Details
              </h3>
              <button
                onClick={() => setIsEditing(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDetails} className="space-y-4">
              <div className="flex items-center gap-4">
                {profile.avatar ? (
                  <img src={profile.avatar} alt={profile.displayName} className="w-14 h-14 rounded-full object-cover border border-amber-500" />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-amber-600 text-white flex items-center justify-center font-bold text-xl uppercase">
                    {profile.displayName?.charAt(0) || 'U'}
                  </div>
                )}
                <div className="space-y-1 flex-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-amber-600" />
                    <span>Profile Photo</span>
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e.target.files?.[0], (url) => setProfile(prev => ({ ...prev, avatar: url })), true)}
                    className="block w-full text-xs text-slate-500"
                  />
                  <input
                    type="text"
                    value={profile.avatar || ''}
                    onChange={(e) => setProfile(prev => ({ ...prev, avatar: e.target.value }))}
                    placeholder="Or paste photo URL..."
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Display Name
                </label>
                <input
                  type="text"
                  value={profile.displayName}
                  onChange={(e) => setProfile(prev => ({ ...prev, displayName: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  type="email"
                  value={profile.email}
                  disabled
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 text-slate-500 text-sm cursor-not-allowed font-mono"
                />
                <span className="text-[10px] text-slate-400">Email cannot be changed directly in reader mode.</span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Bio
                </label>
                <textarea
                  value={profile.bio === 'No bio added yet.' ? '' : profile.bio}
                  placeholder="Tell us a bit about yourself..."
                  onChange={(e) => setProfile(prev => ({ ...prev, bio: e.target.value || 'No bio added yet.' }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-amber-500 resize-none h-20"
                ></textarea>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold uppercase tracking-wider shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
