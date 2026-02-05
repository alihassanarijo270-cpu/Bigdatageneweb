import React, { useEffect, useMemo, useState } from 'react';

type Role = 'user' | 'admin';

type CreditRules = {
  newUserCredits: number;
  generationCost: number;
};

type User = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  credits: number;
  status: 'active' | 'blocked';
  createdAt: string;
};

type ProjectSettings = {
  appName: string;
  theme: 'light' | 'dark';
  primaryColor: string;
  includeAuth: boolean;
  includeDashboard: boolean;
  includeAdminPanel: boolean;
};

type GeneratedOutput = {
  frontend: string;
  backend: string;
  database: string;
  schema: string;
};

type Project = {
  id: string;
  ownerId: string;
  name: string;
  prompt: string;
  status: 'draft' | 'generated' | 'published';
  createdAt: string;
  pages: string[];
  stack: {
    frontend: string;
    backend: string;
    database: string;
  };
  settings: ProjectSettings;
  outputs: GeneratedOutput;
  publishedUrl?: string;
  creditsUsed: number;
};

type LogEntry = {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  metadata?: string;
};

type AuthView = 'login' | 'signup' | 'reset';

type AppView = 'generator' | 'projects' | 'downloads' | 'account' | 'admin';

type DataStore = {
  users: User[];
  projects: Project[];
  logs: LogEntry[];
  creditRules: CreditRules;
};

const STORAGE_KEY = 'ai-app-builder-data';

const ADMIN_EMAIL = 'Alimain7@gmail.com';
const ADMIN_PASSWORD = 'ali123456789';

const DEFAULT_CREDIT_RULES: CreditRules = {
  newUserCredits: 100,
  generationCost: 50,
};

const defaultSettings: ProjectSettings = {
  appName: 'NovaBuild',
  theme: 'dark',
  primaryColor: '#7c3aed',
  includeAuth: true,
  includeDashboard: true,
  includeAdminPanel: true,
};

const generateId = () => Math.random().toString(36).slice(2, 10);

const loadStore = (): DataStore | null => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as DataStore;
  } catch (error) {
    console.error('Failed to parse storage', error);
    return null;
  }
};

const saveStore = (store: DataStore) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
};

const encodeText = (value: string) => new TextEncoder().encode(value);

const hashPassword = async (password: string) => {
  if (window.crypto?.subtle) {
    const digest = await window.crypto.subtle.digest('SHA-256', encodeText(password));
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  let hash = 0;
  for (let i = 0; i < password.length; i += 1) {
    hash = (hash << 5) - hash + password.charCodeAt(i);
    hash |= 0;
  }
  return `fallback-${hash}`;
};

const buildGeneratedOutput = (prompt: string, settings: ProjectSettings): GeneratedOutput => {
  const name = settings.appName;
  return {
    frontend: `// ${name} Frontend (React)
export default function App() {
  return (
    <div className="app">
      <header className="hero">
        <h1>${name}</h1>
        <p>${prompt}</p>
      </header>
      <main>
        <section className="features">
          <h2>Key Features</h2>
          <ul>
            <li>User authentication</li>
            <li>Prompt-based generator</li>
            <li>Admin analytics</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
`,
    backend: `# ${name} Backend (Node/Express)
import express from 'express';
const app = express();
app.use(express.json());

app.post('/api/projects', (req, res) => {
  res.json({ status: 'generated', prompt: req.body.prompt });
});

app.listen(4000, () => console.log('API running on http://localhost:4000'));
`,
    database: `-- ${name} Database Schema (PostgreSQL)
CREATE TABLE users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  credits INT DEFAULT 100,
  role TEXT DEFAULT 'user'
);

CREATE TABLE projects (
  id UUID PRIMARY KEY,
  owner_id UUID REFERENCES users(id),
  name TEXT NOT NULL,
  prompt TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
`,
    schema: `{
  "appName": "${name}",
  "prompt": "${prompt}",
  "pages": ["Home", "About", "Contact", "Login", "Signup", "Dashboard"],
  "theme": "${settings.theme}",
  "primaryColor": "${settings.primaryColor}"
}
`,
  };
};

const downloadArtifact = (fileName: string, content: string, type = 'text/plain') => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const App: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [creditRules, setCreditRules] = useState<CreditRules>(DEFAULT_CREDIT_RULES);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authView, setAuthView] = useState<AuthView>('login');
  const [appView, setAppView] = useState<AppView>('generator');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [ready, setReady] = useState(false);

  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  const [promptInput, setPromptInput] = useState('Build a modern AI website generator for startups.');
  const [projectSettings, setProjectSettings] = useState<ProjectSettings>(defaultSettings);
  const [generatorMessage, setGeneratorMessage] = useState<string | null>(null);

  useEffect(() => {
    const initialize = async () => {
      const stored = loadStore();
      if (stored) {
        setUsers(stored.users);
        setProjects(stored.projects);
        setLogs(stored.logs);
        setCreditRules(stored.creditRules ?? DEFAULT_CREDIT_RULES);
        setReady(true);
        return;
      }

      const adminHash = await hashPassword(ADMIN_PASSWORD);
      const seedUserHash = await hashPassword('demo1234');
      const adminUser: User = {
        id: generateId(),
        name: 'Admin',
        email: ADMIN_EMAIL,
        passwordHash: adminHash,
        role: 'admin',
        credits: 0,
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      const demoUser: User = {
        id: generateId(),
        name: 'Demo Creator',
        email: 'demo@novabuild.ai',
        passwordHash: seedUserHash,
        role: 'user',
        credits: DEFAULT_CREDIT_RULES.newUserCredits,
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      const seedProject: Project = {
        id: generateId(),
        ownerId: demoUser.id,
        name: 'Startup Landing Builder',
        prompt: 'Generate a SaaS landing page with hero, pricing, and testimonials.',
        status: 'generated',
        createdAt: new Date().toISOString(),
        pages: ['Home', 'About', 'Contact', 'Login', 'Signup', 'Dashboard'],
        stack: {
          frontend: 'React + Tailwind',
          backend: 'Node.js + Express',
          database: 'SQLite',
        },
        settings: {
          ...defaultSettings,
          appName: 'StartupSpark',
          theme: 'light',
          primaryColor: '#2563eb',
        },
        outputs: buildGeneratedOutput('Generate a SaaS landing page with hero, pricing, and testimonials.', {
          ...defaultSettings,
          appName: 'StartupSpark',
          theme: 'light',
          primaryColor: '#2563eb',
        }),
        creditsUsed: DEFAULT_CREDIT_RULES.generationCost,
      };

      setUsers([adminUser, demoUser]);
      setProjects([seedProject]);
      setLogs([
        {
          id: generateId(),
          timestamp: new Date().toISOString(),
          actor: 'system',
          action: 'Seeded demo data',
          metadata: 'Admin + demo user created',
        },
      ]);
      setCreditRules(DEFAULT_CREDIT_RULES);
      setReady(true);
    };

    initialize();
  }, []);

  useEffect(() => {
    if (!ready) return;
    saveStore({ users, projects, logs, creditRules });
  }, [users, projects, logs, creditRules, ready]);

  useEffect(() => {
    document.documentElement.classList.remove('theme-light', 'theme-dark');
    document.documentElement.classList.add(`theme-${theme}`);
  }, [theme]);

  const currentProjects = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return projects;
    return projects.filter((project) => project.ownerId === currentUser.id);
  }, [currentUser, projects]);

  const stats = useMemo(() => {
    const totalUsers = users.filter((user) => user.role === 'user').length;
    const totalProjects = projects.length;
    const creditsUsed = projects.reduce((sum, project) => sum + project.creditsUsed, 0);
    return { totalUsers, totalProjects, creditsUsed };
  }, [projects, users]);

  const addLog = (entry: Omit<LogEntry, 'id' | 'timestamp'>) => {
    const newEntry: LogEntry = {
      id: generateId(),
      timestamp: new Date().toISOString(),
      ...entry,
    };
    setLogs((prev) => [newEntry, ...prev].slice(0, 50));
  };

  const handleSignup = async () => {
    setAuthMessage(null);
    if (!authForm.email || !authForm.password || !authForm.confirmPassword) {
      setAuthMessage('Please fill in all fields.');
      return;
    }
    if (authForm.password !== authForm.confirmPassword) {
      setAuthMessage('Passwords do not match.');
      return;
    }
    if (users.some((user) => user.email.toLowerCase() === authForm.email.toLowerCase())) {
      setAuthMessage('Email already exists. Please login instead.');
      return;
    }

    const passwordHash = await hashPassword(authForm.password);
    const newUser: User = {
      id: generateId(),
      name: authForm.name || 'New Creator',
      email: authForm.email,
      passwordHash,
      role: 'user',
      credits: creditRules.newUserCredits,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    setUsers((prev) => [...prev, newUser]);
    addLog({ actor: newUser.email, action: 'Signed up', metadata: `Credits: ${creditRules.newUserCredits}` });
    setAuthMessage('Account created! Please login.');
    setAuthView('login');
  };

  const handleLogin = async () => {
    setAuthMessage(null);
    const existing = users.find((user) => user.email.toLowerCase() === authForm.email.toLowerCase());
    if (!existing) {
      setAuthMessage('Account not found. Please sign up.');
      return;
    }
    if (existing.status === 'blocked') {
      setAuthMessage('Your account is blocked. Contact admin.');
      return;
    }
    const passwordHash = await hashPassword(authForm.password);
    if (passwordHash !== existing.passwordHash) {
      setAuthMessage('Incorrect password.');
      return;
    }
    setCurrentUser(existing);
    setAuthView('login');
    setAppView(existing.role === 'admin' ? 'admin' : 'generator');
    setTheme(existing.role === 'admin' ? 'dark' : projectSettings.theme);
    addLog({ actor: existing.email, action: 'Logged in' });
  };

  const handleResetPassword = () => {
    setAuthMessage('Password reset link sent (demo mode).');
    addLog({ actor: authForm.email || 'unknown', action: 'Requested password reset' });
  };

  const handleLogout = () => {
    if (currentUser) {
      addLog({ actor: currentUser.email, action: 'Logged out' });
    }
    setCurrentUser(null);
    setAuthForm({ name: '', email: '', password: '', confirmPassword: '' });
    setAuthView('login');
  };

  const handleGenerateProject = () => {
    if (!currentUser) return;
    setGeneratorMessage(null);
    if (currentUser.credits < creditRules.generationCost) {
      setGeneratorMessage('Not enough credits. Ask admin to top up.');
      return;
    }
    const projectId = generateId();
    const appName = projectSettings.appName || `NovaBuild-${projectId}`;
    const newProject: Project = {
      id: projectId,
      ownerId: currentUser.id,
      name: appName,
      prompt: promptInput,
      status: 'generated',
      createdAt: new Date().toISOString(),
      pages: ['Home', 'About', 'Contact', 'Login', 'Signup', 'Dashboard'],
      stack: {
        frontend: 'React + Tailwind',
        backend: 'Node.js + Express',
        database: 'SQLite',
      },
      settings: projectSettings,
      outputs: buildGeneratedOutput(promptInput, projectSettings),
      creditsUsed: creditRules.generationCost,
    };

    setProjects((prev) => [newProject, ...prev]);
    setUsers((prev) =>
      prev.map((user) =>
        user.id === currentUser.id
          ? { ...user, credits: user.credits - creditRules.generationCost }
          : user
      )
    );
    setCurrentUser((prev) =>
      prev ? { ...prev, credits: prev.credits - creditRules.generationCost } : prev
    );
    setSelectedProjectId(projectId);
    addLog({ actor: currentUser.email, action: 'Generated project', metadata: newProject.name });
    setGeneratorMessage('Project generated successfully.');
    setAppView('projects');
  };

  const handlePublish = (projectId: string) => {
    const localUrl = `http://localhost:4173/${projectId}`;
    setProjects((prev) =>
      prev.map((project) =>
        project.id === projectId
          ? { ...project, status: 'published', publishedUrl: localUrl }
          : project
      )
    );
    addLog({
      actor: currentUser?.email ?? 'system',
      action: 'Published locally',
      metadata: localUrl,
    });
  };

  const handleUpdateProjectSettings = (projectId: string, updates: Partial<ProjectSettings>) => {
    setProjects((prev) =>
      prev.map((project) =>
        project.id === projectId
          ? {
              ...project,
              settings: { ...project.settings, ...updates },
              outputs: buildGeneratedOutput(project.prompt, { ...project.settings, ...updates }),
            }
          : project
      )
    );
  };

  const handleDeleteProject = (projectId: string) => {
    setProjects((prev) => prev.filter((project) => project.id !== projectId));
    addLog({ actor: currentUser?.email ?? 'system', action: 'Deleted project', metadata: projectId });
  };

  const handleDownload = (project: Project, format: 'zip' | 'exe' | 'files') => {
    const payload = JSON.stringify(
      {
        project,
        files: {
          'frontend/App.tsx': project.outputs.frontend,
          'backend/server.ts': project.outputs.backend,
          'database/schema.sql': project.outputs.database,
          'metadata.json': project.outputs.schema,
        },
      },
      null,
      2
    );
    const fileName = `${project.name.replace(/\s+/g, '_').toLowerCase()}_${format}.${
      format === 'files' ? 'json' : format
    }`;
    downloadArtifact(fileName, payload, 'application/json');
    addLog({
      actor: currentUser?.email ?? 'system',
      action: 'Downloaded project',
      metadata: `${project.name} (${format.toUpperCase()})`,
    });
  };

  const handleBlockUser = (userId: string) => {
    setUsers((prev) =>
      prev.map((user) =>
        user.id === userId ? { ...user, status: user.status === 'blocked' ? 'active' : 'blocked' } : user
      )
    );
  };

  const handleResetCredits = (userId: string) => {
    setUsers((prev) =>
      prev.map((user) =>
        user.id === userId ? { ...user, credits: creditRules.newUserCredits } : user
      )
    );
  };

  const handleDeleteUser = (userId: string) => {
    setUsers((prev) => prev.filter((user) => user.id !== userId));
    setProjects((prev) => prev.filter((project) => project.ownerId !== userId));
  };

  const activeProject = selectedProjectId
    ? projects.find((project) => project.id === selectedProjectId)
    : currentProjects[0];

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <p className="text-sm text-slate-400">Booting NovaBuild Workspace...</p>
          <div className="mt-4 h-2 w-48 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full w-2/3 bg-purple-500 animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="auth-card w-full max-w-5xl grid lg:grid-cols-[1.2fr_1fr] gap-8 p-8 rounded-3xl shadow-2xl">
          <div className="space-y-6">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-purple-400 font-semibold">NovaBuild AI Studio</p>
              <h1 className="text-4xl font-bold mt-3">Prompt-to-Product Builder</h1>
              <p className="text-slate-500 mt-4 leading-relaxed">
                Build complete websites and desktop-ready apps in minutes. Includes authentication, admin
                dashboards, offline publishing, and downloadable bundles.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                ['100 Credits', 'Get started with 100 free credits'],
                ['One Prompt', 'Generate full-stack projects instantly'],
                ['Offline Ready', 'Publish locally without cloud dependencies'],
                ['Admin Control', 'Manage users, credits, and logs'],
              ].map(([title, description]) => (
                <div key={title} className="feature-card p-4 rounded-2xl">
                  <h3 className="font-semibold text-sm">{title}</h3>
                  <p className="text-xs text-slate-500 mt-2">{description}</p>
                </div>
              ))}
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
              <p className="text-xs text-slate-400">Admin Login</p>
              <p className="font-mono text-sm mt-1">{ADMIN_EMAIL}</p>
              <p className="font-mono text-sm">{ADMIN_PASSWORD}</p>
            </div>
          </div>

          <div className="auth-panel p-6 rounded-2xl border border-slate-200/10 bg-white/5">
            <div className="flex gap-2 mb-6">
              {(['login', 'signup', 'reset'] as AuthView[]).map((view) => (
                <button
                  key={view}
                  onClick={() => setAuthView(view)}
                  className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${
                    authView === view
                      ? 'bg-purple-600 text-white'
                      : 'bg-transparent text-slate-500 hover:text-white'
                  }`}
                >
                  {view === 'login' ? 'Login' : view === 'signup' ? 'Sign Up' : 'Reset'}
                </button>
              ))}
            </div>

            {authView === 'signup' && (
              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Full Name"
                  value={authForm.name}
                  onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })}
                  className="input-field"
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={authForm.email}
                  onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
                  className="input-field"
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={authForm.password}
                  onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
                  className="input-field"
                />
                <input
                  type="password"
                  placeholder="Confirm Password"
                  value={authForm.confirmPassword}
                  onChange={(event) => setAuthForm({ ...authForm, confirmPassword: event.target.value })}
                  className="input-field"
                />
                <button onClick={handleSignup} className="primary-button">
                  Create Account
                </button>
              </div>
            )}

            {authView === 'login' && (
              <div className="space-y-4">
                <input
                  type="email"
                  placeholder="Email"
                  value={authForm.email}
                  onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
                  className="input-field"
                />
                <input
                  type="password"
                  placeholder="Password"
                  value={authForm.password}
                  onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
                  className="input-field"
                />
                <button onClick={handleLogin} className="primary-button">
                  Login
                </button>
              </div>
            )}

            {authView === 'reset' && (
              <div className="space-y-4">
                <input
                  type="email"
                  placeholder="Email"
                  value={authForm.email}
                  onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
                  className="input-field"
                />
                <button onClick={handleResetPassword} className="primary-button">
                  Send Reset Link
                </button>
              </div>
            )}

            {authMessage && <p className="text-sm text-purple-300 mt-4">{authMessage}</p>}

            <div className="mt-6 text-xs text-slate-500">
              <p>By continuing you agree to the offline usage policy.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      <aside className="sidebar w-72 hidden lg:flex flex-col border-r border-slate-200/10 p-6">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-[0.3em] text-purple-400 font-semibold">NovaBuild AI</p>
          <h2 className="text-2xl font-bold">Studio Console</h2>
        </div>
        <div className="mt-8 space-y-2">
          {([
            { id: 'generator', label: 'Generator', icon: 'fa-wand-magic-sparkles' },
            { id: 'projects', label: 'Projects', icon: 'fa-layer-group' },
            { id: 'downloads', label: 'Downloads', icon: 'fa-file-arrow-down' },
            { id: 'account', label: 'Account', icon: 'fa-user' },
            ...(currentUser.role === 'admin'
              ? [{ id: 'admin', label: 'Admin Panel', icon: 'fa-shield-halved' }]
              : []),
          ] as { id: AppView; label: string; icon: string }[]).map((item) => (
            <button
              key={item.id}
              onClick={() => setAppView(item.id)}
              className={`nav-button ${appView === item.id ? 'nav-button-active' : ''}`}
            >
              <i className={`fa-solid ${item.icon}`}></i>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <div className="mt-auto space-y-4">
          <div className="card p-4">
            <p className="text-xs text-slate-400">Credits Available</p>
            <p className="text-2xl font-bold text-white">{currentUser.credits}</p>
            <p className="text-xs text-slate-500 mt-2">Generation cost: {creditRules.generationCost}</p>
          </div>
          <button onClick={handleLogout} className="secondary-button w-full">
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 lg:p-10 space-y-8">
        <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Welcome back, {currentUser.name}</h1>
            <p className="text-slate-500 mt-2">
              Build complete apps from a single prompt. Manage credits, preview builds, and publish locally.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="toggle-group">
              <button
                onClick={() => setTheme('light')}
                className={`toggle-button ${theme === 'light' ? 'toggle-button-active' : ''}`}
              >
                <i className="fa-solid fa-sun"></i>
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`toggle-button ${theme === 'dark' ? 'toggle-button-active' : ''}`}
              >
                <i className="fa-solid fa-moon"></i>
              </button>
            </div>
            <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500">
              <i className="fa-solid fa-shield"></i>
              Offline-Ready • Windows 11 Compatible
            </div>
          </div>
        </header>

        {appView === 'generator' && (
          <section className="grid lg:grid-cols-[1.2fr_0.8fr] gap-8">
            <div className="space-y-6">
              <div className="card p-6">
                <h2 className="text-xl font-semibold">Prompt your next product</h2>
                <p className="text-sm text-slate-500 mt-2">
                  Describe the website or app. NovaBuild creates frontend, backend, database schema, and
                  documentation.
                </p>
                <textarea
                  value={promptInput}
                  onChange={(event) => setPromptInput(event.target.value)}
                  className="textarea-field mt-4"
                  rows={5}
                ></textarea>
                <div className="mt-4 flex flex-wrap gap-3">
                  {[
                    'AI Website Generator for agencies',
                    'Windows 11 desktop app for offline invoicing',
                    'Prompt-based SaaS builder with admin panel',
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => setPromptInput(suggestion)}
                      className="chip"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              <div className="card p-6">
                <h3 className="text-lg font-semibold">Project Settings</h3>
                <div className="grid sm:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="label">App Name</label>
                    <input
                      type="text"
                      value={projectSettings.appName}
                      onChange={(event) =>
                        setProjectSettings({ ...projectSettings, appName: event.target.value })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label">Primary Color</label>
                    <input
                      type="color"
                      value={projectSettings.primaryColor}
                      onChange={(event) =>
                        setProjectSettings({ ...projectSettings, primaryColor: event.target.value })
                      }
                      className="input-field h-12"
                    />
                  </div>
                  <div>
                    <label className="label">Theme</label>
                    <select
                      value={projectSettings.theme}
                      onChange={(event) =>
                        setProjectSettings({
                          ...projectSettings,
                          theme: event.target.value as ProjectSettings['theme'],
                        })
                      }
                      className="input-field"
                    >
                      <option value="dark">Dark</option>
                      <option value="light">Light</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Include Modules</label>
                    <div className="flex flex-col gap-2">
                      {([
                        { key: 'includeAuth', label: 'Authentication' },
                        { key: 'includeDashboard', label: 'User Dashboard' },
                        { key: 'includeAdminPanel', label: 'Admin Panel' },
                      ] as { key: keyof ProjectSettings; label: string }[]).map((item) => (
                        <label key={item.key} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={projectSettings[item.key] as boolean}
                            onChange={(event) =>
                              setProjectSettings({
                                ...projectSettings,
                                [item.key]: event.target.checked,
                              })
                            }
                          />
                          {item.label}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="card p-6">
                <h3 className="text-lg font-semibold">Generated Output Preview</h3>
                <div className="grid sm:grid-cols-2 gap-4 mt-4">
                  {([
                    ['Frontend', 'React + Tailwind starter with responsive UI'],
                    ['Backend', 'Node.js REST API with secure hashing'],
                    ['Database', 'SQLite schema with user/project tables'],
                    ['Docs', 'PRD, architecture, flows, roadmap'],
                  ] as [string, string][]).map(([title, description]) => (
                    <div key={title} className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
                      <p className="text-sm font-semibold">{title}</p>
                      <p className="text-xs text-slate-500 mt-2">{description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="card p-6">
                <h3 className="text-lg font-semibold">Credit Summary</h3>
                <div className="mt-4 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Available Credits</span>
                    <span className="font-semibold">{currentUser.credits}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Cost per Generation</span>
                    <span className="font-semibold">{creditRules.generationCost}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Estimated Remaining Builds</span>
                    <span className="font-semibold">
                      {Math.floor(currentUser.credits / creditRules.generationCost)}
                    </span>
                  </div>
                </div>
                <button onClick={handleGenerateProject} className="primary-button w-full mt-6">
                  Generate Full App (50 Credits)
                </button>
                {generatorMessage && <p className="text-xs text-purple-300 mt-3">{generatorMessage}</p>}
              </div>

              <div className="card p-6">
                <h3 className="text-lg font-semibold">Required Pages</h3>
                <ul className="mt-4 space-y-2 text-sm text-slate-500">
                  {['Home', 'About', 'Contact', 'Login', 'Signup', 'Dashboard'].map((page) => (
                    <li key={page} className="flex items-center gap-2">
                      <i className="fa-solid fa-check text-emerald-400"></i>
                      {page}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {appView === 'projects' && (
          <section className="grid lg:grid-cols-[1fr_1.2fr] gap-8">
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold">Your Projects</h2>
              {currentProjects.length === 0 && (
                <div className="card p-6 text-sm text-slate-500">
                  No projects yet. Generate one from the prompt builder.
                </div>
              )}
              {currentProjects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => setSelectedProjectId(project.id)}
                  className={`project-card ${activeProject?.id === project.id ? 'project-card-active' : ''}`}
                >
                  <div>
                    <p className="font-semibold">{project.name}</p>
                    <p className="text-xs text-slate-500 mt-1">{project.prompt}</p>
                  </div>
                  <div className="text-xs text-slate-500 mt-4 flex items-center gap-2">
                    <span className="badge">{project.status}</span>
                    <span>{new Date(project.createdAt).toLocaleDateString()}</span>
                  </div>
                </button>
              ))}
            </div>

            {activeProject && (
              <div className="space-y-6">
                <div className="card p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-semibold">{activeProject.name}</h3>
                      <p className="text-sm text-slate-500 mt-2">{activeProject.prompt}</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() => handlePublish(activeProject.id)}
                        className="secondary-button"
                      >
                        Publish Locally
                      </button>
                      <button
                        onClick={() => handleDeleteProject(activeProject.id)}
                        className="ghost-button"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  {activeProject.publishedUrl && (
                    <div className="mt-4 text-xs text-emerald-400">
                      Local URL: {activeProject.publishedUrl}
                    </div>
                  )}
                </div>

                <div className="card p-6">
                  <h4 className="text-lg font-semibold">Preview Pages</h4>
                  <div className="grid sm:grid-cols-3 gap-3 mt-4">
                    {activeProject.pages.map((page) => (
                      <div key={page} className="page-preview">
                        <p className="text-sm font-semibold">{page}</p>
                        <p className="text-xs text-slate-500 mt-2">
                          {page} page with hero, CTA, and responsive layout.
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="card p-6">
                  <h4 className="text-lg font-semibold">Edit Basic Settings</h4>
                  <div className="grid sm:grid-cols-2 gap-4 mt-4">
                    <div>
                      <label className="label">App Name</label>
                      <input
                        value={activeProject.settings.appName}
                        onChange={(event) =>
                          handleUpdateProjectSettings(activeProject.id, {
                            appName: event.target.value,
                          })
                        }
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="label">Primary Color</label>
                      <input
                        type="color"
                        value={activeProject.settings.primaryColor}
                        onChange={(event) =>
                          handleUpdateProjectSettings(activeProject.id, {
                            primaryColor: event.target.value,
                          })
                        }
                        className="input-field h-12"
                      />
                    </div>
                    <div>
                      <label className="label">Theme</label>
                      <select
                        value={activeProject.settings.theme}
                        onChange={(event) =>
                          handleUpdateProjectSettings(activeProject.id, {
                            theme: event.target.value as ProjectSettings['theme'],
                          })
                        }
                        className="input-field"
                      >
                        <option value="dark">Dark</option>
                        <option value="light">Light</option>
                      </select>
                    </div>
                    <div>
                      <label className="label">Modules</label>
                      <div className="flex flex-col gap-2">
                        {([
                          { key: 'includeAuth', label: 'Authentication' },
                          { key: 'includeDashboard', label: 'Dashboard' },
                          { key: 'includeAdminPanel', label: 'Admin Panel' },
                        ] as { key: keyof ProjectSettings; label: string }[]).map((item) => (
                          <label key={item.key} className="flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={activeProject.settings[item.key] as boolean}
                              onChange={(event) =>
                                handleUpdateProjectSettings(activeProject.id, {
                                  [item.key]: event.target.checked,
                                })
                              }
                            />
                            {item.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="card p-6">
                  <h4 className="text-lg font-semibold">Generated Files Snapshot</h4>
                  <div className="grid sm:grid-cols-2 gap-4 mt-4">
                    {([
                      ['frontend/App.tsx', activeProject.outputs.frontend],
                      ['backend/server.ts', activeProject.outputs.backend],
                      ['database/schema.sql', activeProject.outputs.database],
                      ['metadata.json', activeProject.outputs.schema],
                    ] as [string, string][]).map(([title, content]) => (
                      <div key={title} className="code-card">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>{title}</span>
                          <span className="badge">auto</span>
                        </div>
                        <pre className="code-block">{content}</pre>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {appView === 'downloads' && (
          <section className="space-y-6">
            <div className="card p-6">
              <h2 className="text-2xl font-semibold">Download Center</h2>
              <p className="text-sm text-slate-500 mt-2">
                Export projects as ZIP bundles, Windows EXE placeholders, or raw file archives. All
                downloads work locally with no cloud dependency.
              </p>
            </div>
            <div className="grid lg:grid-cols-2 gap-6">
              {currentProjects.map((project) => (
                <div key={project.id} className="card p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{project.name}</p>
                      <p className="text-xs text-slate-500 mt-1">{project.prompt}</p>
                    </div>
                    <span className="badge">{project.status}</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      onClick={() => handleDownload(project, 'zip')}
                      className="secondary-button"
                    >
                      Download ZIP
                    </button>
                    <button
                      onClick={() => handleDownload(project, 'exe')}
                      className="secondary-button"
                    >
                      Download EXE
                    </button>
                    <button
                      onClick={() => handleDownload(project, 'files')}
                      className="secondary-button"
                    >
                      Download Files
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {appView === 'account' && (
          <section className="space-y-6">
            <div className="card p-6">
              <h2 className="text-2xl font-semibold">Account Overview</h2>
              <div className="grid sm:grid-cols-2 gap-6 mt-6">
                <div>
                  <p className="text-xs text-slate-500">Name</p>
                  <p className="font-semibold">{currentUser.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Email</p>
                  <p className="font-semibold">{currentUser.email}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Role</p>
                  <p className="font-semibold capitalize">{currentUser.role}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Credits</p>
                  <p className="font-semibold">{currentUser.credits}</p>
                </div>
              </div>
            </div>
            <div className="card p-6">
              <h3 className="text-lg font-semibold">Activity Logs</h3>
              <div className="mt-4 space-y-3 max-h-60 overflow-y-auto">
                {logs.map((log) => (
                  <div key={log.id} className="log-row">
                    <div>
                      <p className="text-sm font-semibold">{log.action}</p>
                      <p className="text-xs text-slate-500">{log.actor}</p>
                    </div>
                    <div className="text-xs text-slate-500 text-right">
                      {new Date(log.timestamp).toLocaleString()}
                      {log.metadata && <p>{log.metadata}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {appView === 'admin' && currentUser.role === 'admin' && (
          <section className="space-y-6">
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                ['Total Users', stats.totalUsers.toString()],
                ['Total Projects', stats.totalProjects.toString()],
                ['Credits Used', stats.creditsUsed.toString()],
              ].map(([title, value]) => (
                <div key={title} className="card p-6">
                  <p className="text-xs text-slate-500">{title}</p>
                  <p className="text-2xl font-bold mt-2">{value}</p>
                </div>
              ))}
            </div>

            <div className="card p-6">
              <h3 className="text-lg font-semibold">Credit Rules</h3>
              <div className="grid sm:grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="label">New User Credits</label>
                  <input
                    type="number"
                    value={creditRules.newUserCredits}
                    onChange={(event) =>
                      setCreditRules({
                        ...creditRules,
                        newUserCredits: Number(event.target.value),
                      })
                    }
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label">Cost per Generation</label>
                  <input
                    type="number"
                    value={creditRules.generationCost}
                    onChange={(event) =>
                      setCreditRules({
                        ...creditRules,
                        generationCost: Number(event.target.value),
                      })
                    }
                    className="input-field"
                  />
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card p-6">
                <h3 className="text-lg font-semibold">Manage Users</h3>
                <div className="mt-4 space-y-4 max-h-72 overflow-y-auto">
                  {users
                    .filter((user) => user.role === 'user')
                    .map((user) => (
                      <div key={user.id} className="user-row">
                        <div>
                          <p className="font-semibold text-sm">{user.name}</p>
                          <p className="text-xs text-slate-500">{user.email}</p>
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs">
                          <button
                            onClick={() => handleBlockUser(user.id)}
                            className="ghost-button"
                          >
                            {user.status === 'blocked' ? 'Unblock' : 'Block'}
                          </button>
                          <button
                            onClick={() => handleResetCredits(user.id)}
                            className="ghost-button"
                          >
                            Reset Credits
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user.id)}
                            className="ghost-button"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              <div className="card p-6">
                <h3 className="text-lg font-semibold">Manage Projects</h3>
                <div className="mt-4 space-y-4 max-h-72 overflow-y-auto">
                  {projects.map((project) => (
                    <div key={project.id} className="user-row">
                      <div>
                        <p className="font-semibold text-sm">{project.name}</p>
                        <p className="text-xs text-slate-500">{project.prompt}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteProject(project.id)}
                        className="ghost-button text-xs"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card p-6">
              <h3 className="text-lg font-semibold">System Logs</h3>
              <div className="mt-4 space-y-3 max-h-60 overflow-y-auto">
                {logs.map((log) => (
                  <div key={log.id} className="log-row">
                    <div>
                      <p className="text-sm font-semibold">{log.action}</p>
                      <p className="text-xs text-slate-500">{log.actor}</p>
                    </div>
                    <div className="text-xs text-slate-500 text-right">
                      {new Date(log.timestamp).toLocaleString()}
                      {log.metadata && <p>{log.metadata}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default App;
