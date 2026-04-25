import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from 'recharts';
import { parseResultXml, type Stats } from './parseXml';
import { Activity, ChartBar as BarChart2, Eye, Layers, Target, TrendingUp } from 'lucide-react';
import './dashboard.css';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6', '#ec4899', '#84cc16'];

const avg = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;

type Tab = 'overview' | 'timeline' | 'classes' | 'detections';

export default function App() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  useEffect(() => {
    parseResultXml().then((s) => {
      setStats(s);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="loader-screen">
        <div className="loader-inner">
          <div className="spinner" />
          <p>Parsing YOLO detections...</p>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const classData = Object.entries(stats.classCounts)
    .map(([name, count]) => ({
      name,
      count,
      avgConf: parseFloat(avg(stats.classConfidences[name]).toFixed(3)),
    }))
    .sort((a, b) => b.count - a.count);

  const confData = Object.entries(stats.confidenceBuckets).map(([range, count]) => ({
    range, count,
  }));

  const frameKeys = Object.keys(stats.frameDetectionCounts)
    .map(Number)
    .sort((a, b) => a - b);

  const step = Math.max(1, Math.floor(frameKeys.length / 200));
  const timelineData = frameKeys
    .filter((_, i) => i % step === 0)
    .map((f) => ({ frame: f, detections: stats.frameDetectionCounts[f] }));

  const topClasses = classData.slice(0, 6);
  const overallAvgConf = avg(stats.detections.map((d) => d.confidence));

  const classIndex: Record<string, number> = {};
  Object.keys(stats.classCounts).forEach((k, i) => { classIndex[k] = i; });

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <BarChart2 size={18} /> },
    { id: 'timeline', label: 'Timeline', icon: <TrendingUp size={18} /> },
    { id: 'classes', label: 'Classes', icon: <Layers size={18} /> },
    { id: 'detections', label: 'Detections', icon: <Target size={18} /> },
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">
          <Eye size={22} />
          <span>YOLO<strong>Vision</strong></span>
        </div>
        <nav>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <Activity size={13} />
          <span>YOLOv8n &bull; result.xml</span>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1>{tabs.find((t) => t.id === activeTab)?.label}</h1>
            <p className="subtitle">YOLO Object Detection Analysis &mdash; result.xml</p>
          </div>
          <div className="badge-live">
            <span className="dot" />
            Analysis Complete
          </div>
        </header>

        <div className="content">
          {activeTab === 'overview' && (
            <>
              <div className="kpi-grid">
                <KpiCard icon={<Target size={20} />} label="Total Detections" value={stats.totalDetections.toLocaleString()} color="blue" />
                <KpiCard icon={<Eye size={20} />} label="Frames Processed" value={stats.totalFrames.toLocaleString()} color="green" />
                <KpiCard icon={<Layers size={20} />} label="Object Classes" value={Object.keys(stats.classCounts).length} color="amber" />
                <KpiCard icon={<Activity size={20} />} label="Avg Confidence" value={`${(overallAvgConf * 100).toFixed(1)}%`} color="cyan" />
              </div>

              <div className="charts-row">
                <div className="card">
                  <h3>Detections per Class</h3>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={classData.slice(0, 12)} margin={{ top: 8, right: 12, left: 0, bottom: 50 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} angle={-40} textAnchor="end" interval={0} />
                      <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {classData.slice(0, 12).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="card">
                  <h3>Confidence Distribution</h3>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={confData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="range" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="charts-row">
                <div className="card">
                  <h3>Class Distribution</h3>
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie
                        data={topClasses}
                        dataKey="count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={95}
                        label={({ name, percent }: { name?: string; percent?: number }) => `${name ?? ''} ${((percent ?? 0) * 100).toFixed(0)}%`}
                        labelLine={{ stroke: '#334155' }}
                      >
                        {topClasses.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="card">
                  <h3>Top Classes Breakdown</h3>
                  <ul className="stat-list">
                    {classData.slice(0, 8).map((c, i) => (
                      <li key={c.name}>
                        <span className="rank">{i + 1}</span>
                        <span className="cls-dot" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="cls-name">{c.name}</span>
                        <div className="bar-wrap">
                          <div className="bar-fill" style={{ width: `${(c.count / classData[0].count) * 100}%`, background: COLORS[i % COLORS.length] }} />
                        </div>
                        <span className="cls-count">{c.count.toLocaleString()}</span>
                        <span className="cls-conf">{(c.avgConf * 100).toFixed(0)}%</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}

          {activeTab === 'timeline' && (
            <div className="card full-width">
              <h3>Detection Density Across Frames</h3>
              <p className="card-sub">Sampled timeline showing how many objects were detected per frame</p>
              <ResponsiveContainer width="100%" height={420}>
                <LineChart data={timelineData} margin={{ top: 8, right: 24, left: 0, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="frame" tick={{ fill: '#94a3b8', fontSize: 11 }} label={{ value: 'Frame Index', position: 'insideBottomRight', offset: -8, fill: '#64748b', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} label={{ value: 'Detections', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 12 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 13 }} />
                  <Line type="monotone" dataKey="detections" stroke="#3b82f6" dot={false} strokeWidth={2} name="Detections" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {activeTab === 'classes' && (
            <div className="card full-width">
              <h3>Average Confidence per Class</h3>
              <p className="card-sub">Higher confidence means the model is more certain about the detected object</p>
              <ResponsiveContainer width="100%" height={Math.max(320, classData.length * 36)}>
                <BarChart data={classData} layout="vertical" margin={{ top: 8, right: 60, left: 90, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis type="number" domain={[0, 1]} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#e2e8f0', fontSize: 13 }} width={85} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${(Number(v) * 100).toFixed(1)}%`, 'Avg Confidence']} />
                  <Bar dataKey="avgConf" radius={[0, 4, 4, 0]}>
                    {classData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {activeTab === 'detections' && (
            <div className="card full-width">
              <h3>
                Detection Records
                <span className="count-badge">{stats.detections.length.toLocaleString()} total</span>
              </h3>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Frame</th>
                      <th>Class</th>
                      <th>Confidence</th>
                      <th>Bounding Box</th>
                      <th>W x H (px)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.detections.slice(0, 500).map((d, i) => {
                      const ci = classIndex[d.name] ?? 0;
                      return (
                        <tr key={i}>
                          <td className="muted">{i + 1}</td>
                          <td>{d.frameId}</td>
                          <td>
                            <span className="cls-pill" style={{ background: COLORS[ci % COLORS.length] + '22', color: COLORS[ci % COLORS.length] }}>
                              {d.name}
                            </span>
                          </td>
                          <td>
                            <span className={`conf-badge ${d.confidence >= 0.8 ? 'high' : d.confidence >= 0.6 ? 'mid' : 'low'}`}>
                              {(d.confidence * 100).toFixed(0)}%
                            </span>
                          </td>
                          <td className="mono muted">{d.xmin},{d.ymin} &rarr; {d.xmax},{d.ymax}</td>
                          <td className="muted">{d.xmax - d.xmin} x {d.ymax - d.ymin}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {stats.detections.length > 500 && (
                  <p className="table-note">Showing first 500 of {stats.detections.length.toLocaleString()} records</p>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

const tooltipStyle = {
  background: '#0f172a',
  border: '1px solid #1e293b',
  borderRadius: 8,
  color: '#f1f5f9',
  fontSize: 13,
};

function KpiCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string | number; color: string }) {
  return (
    <div className={`kpi-card kpi-${color}`}>
      <div className="kpi-icon">{icon}</div>
      <div className="kpi-text">
        <p className="kpi-label">{label}</p>
        <p className="kpi-value">{value}</p>
      </div>
    </div>
  );
}
