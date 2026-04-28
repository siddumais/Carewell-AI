import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    Box, Typography, Grid, Paper, Slider, Button, TextField, Card, CardContent,
    CircularProgress, Snackbar, Alert, Divider, Avatar, Chip, Tabs, Tab, Rating,
    LinearProgress, ToggleButton, ToggleButtonGroup,
} from '@mui/material';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
    Smile, Frown, Meh, Heart, Wind, Moon, Send, Bot, User,
    Zap, TrendingUp, Activity, Bed,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { logWellness, getWellnessHistory, sendWellnessChat, getWellnessStats } from '../services/api';

// ─── Helpers ───
const getMoodIcon = (score) => {
    if (score < 4) return <Frown size={28} color="#E76F51" />;
    if (score < 7) return <Meh size={28} color="#E9C46A" />;
    return <Smile size={28} color="#2A9D8F" />;
};
const getMoodLabel = (s) => s <= 2 ? 'Very Low' : s <= 4 ? 'Low' : s <= 6 ? 'Okay' : s <= 8 ? 'Good' : 'Excellent';
const getMoodColor = (s) => s < 4 ? '#E76F51' : s < 7 ? '#E9C46A' : '#2A9D8F';

// ─── Tab Panel ───
const TabPanel = ({ children, value, index }) => (
    <Box role="tabpanel" hidden={value !== index} sx={{ pt: 3 }}>
        {value === index && children}
    </Box>
);

// ─── Wellness Stat Cards ───
const WellnessStatCards = ({ stats }) => {
    const cards = [
        { label: 'Avg Mood (7d)', value: stats.avgMood || '—', unit: '/10', icon: <Smile size={22} />, color: '#2A9D8F' },
        { label: 'Avg Sleep', value: stats.avgSleep || '—', unit: 'hrs', icon: <Bed size={22} />, color: '#264653' },
        { label: 'Avg Stress', value: stats.avgStress || '—', unit: '/10', icon: <Zap size={22} />, color: '#E76F51' },
        { label: 'Log Streak', value: stats.streak || 0, unit: 'days', icon: <TrendingUp size={22} />, color: '#9C27B0' },
    ];
    return (
        <Grid container spacing={2} sx={{ mb: 3 }}>
            {cards.map((c) => (
                <Grid item xs={6} sm={3} key={c.label}>
                    <Paper sx={{ p: 2, textAlign: 'center', borderTop: `3px solid ${c.color}` }}>
                        <Box sx={{ color: c.color, display: 'flex', justifyContent: 'center', mb: 0.5 }}>{c.icon}</Box>
                        <Typography variant="h5" fontWeight="bold">{c.value}<Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>{c.unit}</Typography></Typography>
                        <Typography variant="caption" color="text.secondary">{c.label}</Typography>
                    </Paper>
                </Grid>
            ))}
        </Grid>
    );
};

// ─── Mood Trend Chart ───
const MoodTrendChart = ({ trend }) => (
    <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" fontWeight="600" gutterBottom>📈 7-Day Wellness Trend</Typography>
        {trend.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography color="text.secondary">Start logging to see your trends here.</Typography>
            </Box>
        ) : (
            <ResponsiveContainer width="100%" height={220}>
                <LineChart data={trend} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 10]} axisLine={false} tickLine={false} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="mood" stroke="#2A9D8F" strokeWidth={2} dot={{ r: 4 }} name="Mood" connectNulls />
                    <Line type="monotone" dataKey="sleep" stroke="#264653" strokeWidth={2} dot={{ r: 4 }} name="Sleep hrs" connectNulls />
                    <Line type="monotone" dataKey="stress" stroke="#E76F51" strokeWidth={2} dot={{ r: 4 }} name="Stress" connectNulls />
                </LineChart>
            </ResponsiveContainer>
        )}
    </Paper>
);

// ─── Mood Tracker ───
const MoodTracker = ({ userId, onLogged }) => {
    const [mood, setMood] = useState(5);
    const [note, setNote] = useState('');
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState([]);
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

    const fetchHistory = useCallback(async () => {
        if (!userId) return;
        try { setHistory(await getWellnessHistory(userId)); } catch (e) {}
    }, [userId]);

    useEffect(() => { fetchHistory(); }, [fetchHistory]);

    const handleLog = async () => {
        if (!userId) return setSnackbar({ open: true, message: 'Please log in first', severity: 'error' });
        setLoading(true);
        try {
            await logWellness(userId, mood, note, 'mood_check');
            setSnackbar({ open: true, message: '✅ Mood logged!', severity: 'success' });
            setNote('');
            fetchHistory();
            onLogged?.();
        } catch { setSnackbar({ open: true, message: 'Failed to log mood', severity: 'error' }); }
        finally { setLoading(false); }
    };

    return (
        <>
            <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="h6" fontWeight="600" gutterBottom>😊 How are you feeling today?</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, my: 2 }}>
                    {getMoodIcon(mood)}
                    <Box sx={{ flexGrow: 1 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                            <Typography variant="caption" color="text.secondary">1 — Very Low</Typography>
                            <Typography variant="body2" fontWeight="700" sx={{ color: getMoodColor(mood) }}>{mood}/10 — {getMoodLabel(mood)}</Typography>
                            <Typography variant="caption" color="text.secondary">10 — Excellent</Typography>
                        </Box>
                        <Slider value={mood} onChange={(_, v) => setMood(v)} min={1} max={10} step={1} marks sx={{ color: getMoodColor(mood) }} />
                    </Box>
                </Box>
                <TextField fullWidth multiline rows={2} placeholder="Add a note about your day... (optional)" value={note} onChange={(e) => setNote(e.target.value)} sx={{ mb: 2 }} />
                <Button variant="contained" size="large" fullWidth onClick={handleLog} disabled={loading}
                    startIcon={loading ? <CircularProgress size={18} color="inherit" /> : null}>
                    {loading ? 'Saving...' : 'Log Mood'}
                </Button>
            </Paper>

            {history.filter(h => h.activityType === 'mood_check').length > 0 && (
                <Paper sx={{ p: 3 }}>
                    <Typography variant="subtitle1" fontWeight="600" gutterBottom>Recent Mood Logs</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2 }}>
                        {history.filter(h => h.activityType === 'mood_check').slice(0, 5).map((e, i) => (
                            <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                                {getMoodIcon(e.moodScore)}
                                <Box sx={{ flexGrow: 1 }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <Chip label={`${e.moodScore}/10`} size="small" sx={{ bgcolor: getMoodColor(e.moodScore), color: '#fff', fontWeight: 700 }} />
                                        <Typography variant="caption" color="text.secondary">{new Date(e.loggedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</Typography>
                                    </Box>
                                    {e.note && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>{e.note}</Typography>}
                                </Box>
                            </Box>
                        ))}
                    </Box>
                </Paper>
            )}
            <Snackbar open={snackbar.open} autoHideDuration={3000} onClose={() => setSnackbar(s => ({ ...s, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
                <Alert severity={snackbar.severity} variant="filled" onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
            </Snackbar>
        </>
    );
};

// ─── Sleep Tracker ───
const SleepTracker = ({ userId, onLogged }) => {
    const [hours, setHours] = useState(7);
    const [quality, setQuality] = useState(3);
    const [note, setNote] = useState('');
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState([]);
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

    const fetchHistory = useCallback(async () => {
        if (!userId) return;
        try { const all = await getWellnessHistory(userId); setHistory(all.filter(h => h.activityType === 'sleep_log')); } catch {}
    }, [userId]);

    useEffect(() => { fetchHistory(); }, [fetchHistory]);

    const sleepTip = hours < 6 ? '⚠️ You\'re getting less than the recommended 7-9 hours. Try going to bed 30 min earlier.' :
        hours > 9 ? '💤 Sleeping more than 9 hours can leave you groggy. Aim for 7-8 hours.' :
            '✅ Great sleep duration! Consistency is key — try to sleep and wake at the same time daily.';

    const qualityLabels = ['', 'Very Poor', 'Poor', 'Fair', 'Good', 'Excellent'];

    const handleLog = async () => {
        if (!userId) return;
        setLoading(true);
        try {
            await logWellness(userId, 5, note, 'sleep_log', { sleepHours: hours, sleepQuality: quality });
            setSnackbar({ open: true, message: '✅ Sleep logged!', severity: 'success' });
            setNote(''); fetchHistory(); onLogged?.();
        } catch { setSnackbar({ open: true, message: 'Failed to log sleep', severity: 'error' }); }
        finally { setLoading(false); }
    };

    return (
        <>
            <Paper sx={{ p: 3, mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <Moon size={24} color="#264653" />
                    <Typography variant="h6" fontWeight="600">Sleep Tracker</Typography>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>How many hours did you sleep last night?</Typography>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                    <Typography variant="h3" fontWeight="bold" color="#264653" sx={{ minWidth: 70 }}>{hours}h</Typography>
                    <Box sx={{ flexGrow: 1 }}>
                        <Slider value={hours} onChange={(_, v) => setHours(v)} min={2} max={12} step={0.5} marks={[2,4,6,8,10,12].map(v=>({value:v,label:`${v}h`}))}
                            sx={{ color: hours < 6 ? '#E76F51' : hours > 9 ? '#E9C46A' : '#2A9D8F' }} />
                    </Box>
                </Box>

                <Alert severity={hours < 6 ? 'warning' : hours > 9 ? 'info' : 'success'} sx={{ mb: 3, fontSize: '0.85rem' }}>{sleepTip}</Alert>

                <Typography variant="body2" fontWeight="600" sx={{ mb: 1 }}>Sleep Quality</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                    <Rating value={quality} onChange={(_, v) => setQuality(v || 1)} max={5} size="large" sx={{ color: '#E9C46A' }} />
                    <Typography variant="body2" color="text.secondary">{qualityLabels[quality]}</Typography>
                </Box>

                <TextField fullWidth multiline rows={2} placeholder="Any notes about your sleep? (e.g. woke up multiple times, vivid dreams...)" value={note} onChange={(e) => setNote(e.target.value)} sx={{ mb: 2 }} />
                <Button variant="contained" size="large" fullWidth onClick={handleLog} disabled={loading}
                    sx={{ bgcolor: '#264653', '&:hover': { bgcolor: '#1d3540' } }}
                    startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <Bed size={18} />}>
                    {loading ? 'Saving...' : 'Log Sleep'}
                </Button>
            </Paper>

            {history.length > 0 && (
                <Paper sx={{ p: 3 }}>
                    <Typography variant="subtitle1" fontWeight="600" gutterBottom>Recent Sleep Logs</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2 }}>
                        {history.slice(0, 5).map((e, i) => (
                            <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                                <Moon size={22} color="#264653" />
                                <Box sx={{ flexGrow: 1 }}>
                                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                                        <Chip label={`${e.sleepHours}h`} size="small" sx={{ bgcolor: '#264653', color: '#fff', fontWeight: 700 }} />
                                        <Rating value={e.sleepQuality || 0} readOnly max={5} size="small" sx={{ color: '#E9C46A' }} />
                                        <Typography variant="caption" color="text.secondary">{new Date(e.loggedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Typography>
                                    </Box>
                                    {e.note && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>{e.note}</Typography>}
                                </Box>
                            </Box>
                        ))}
                    </Box>
                </Paper>
            )}
            <Snackbar open={snackbar.open} autoHideDuration={3000} onClose={() => setSnackbar(s => ({ ...s, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
                <Alert severity={snackbar.severity} variant="filled" onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
            </Snackbar>
        </>
    );
};

// ─── Stress Tracker ───
const COPING_TIPS = {
    low: [
        { title: 'Keep it up! 🎉', tip: 'Your stress is low. Maintain this by protecting your sleep and exercise routine.' },
        { title: 'Gratitude moment', tip: 'Take 2 minutes to write 3 things you are grateful for today.' },
    ],
    medium: [
        { title: 'Box Breathing', tip: 'Breathe in 4s → Hold 4s → Out 4s → Hold 4s. Repeat 4 times to calm your nervous system.' },
        { title: 'Take a short walk', tip: 'A 10-minute walk can reduce cortisol levels significantly. Step outside if possible.' },
        { title: 'Progressive muscle relaxation', tip: 'Tense each muscle group for 5s, then release. Start from your toes and work up.' },
    ],
    high: [
        { title: '⚠️ High stress detected', tip: 'Take a break right now. Step away from whatever is causing stress for at least 10 minutes.' },
        { title: '4-7-8 Breathing', tip: 'Breathe in 4s → Hold 7s → Exhale 8s. This activates your parasympathetic nervous system.' },
        { title: 'Reach out', tip: 'Talk to someone you trust. Social support is one of the most effective stress relievers.' },
        { title: 'Consider professional help', tip: 'If high stress persists, consider speaking with a mental health professional.' },
    ],
};

const StressTracker = ({ userId, onLogged }) => {
    const [stress, setStress] = useState(5);
    const [note, setNote] = useState('');
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState([]);
    const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

    const fetchHistory = useCallback(async () => {
        if (!userId) return;
        try { const all = await getWellnessHistory(userId); setHistory(all.filter(h => h.activityType === 'stress_log')); } catch {}
    }, [userId]);

    useEffect(() => { fetchHistory(); }, [fetchHistory]);

    const tier = stress <= 3 ? 'low' : stress <= 6 ? 'medium' : 'high';
    const tierColor = { low: '#2A9D8F', medium: '#E9C46A', high: '#E76F51' }[tier];
    const tierLabel = { low: 'Low Stress', medium: 'Moderate Stress', high: 'High Stress' }[tier];
    const tips = COPING_TIPS[tier];

    const handleLog = async () => {
        if (!userId) return;
        setLoading(true);
        try {
            await logWellness(userId, 5, note, 'stress_log', { stressLevel: stress });
            setSnackbar({ open: true, message: '✅ Stress logged!', severity: 'success' });
            setNote(''); fetchHistory(); onLogged?.();
        } catch { setSnackbar({ open: true, message: 'Failed to log stress', severity: 'error' }); }
        finally { setLoading(false); }
    };

    return (
        <>
            <Paper sx={{ p: 3, mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <Zap size={24} color={tierColor} />
                    <Typography variant="h6" fontWeight="600">Stress Tracker</Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                    <Box sx={{ textAlign: 'center', minWidth: 80 }}>
                        <Typography variant="h3" fontWeight="bold" sx={{ color: tierColor, lineHeight: 1 }}>{stress}</Typography>
                        <Typography variant="caption" sx={{ color: tierColor, fontWeight: 600 }}>{tierLabel}</Typography>
                    </Box>
                    <Box sx={{ flexGrow: 1 }}>
                        <Slider value={stress} onChange={(_, v) => setStress(v)} min={1} max={10} step={1} marks
                            sx={{ color: tierColor, '& .MuiSlider-thumb': { width: 22, height: 22 } }} />
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="caption" color="text.secondary">1 — Calm</Typography>
                            <Typography variant="caption" color="text.secondary">10 — Overwhelmed</Typography>
                        </Box>
                    </Box>
                </Box>

                {/* Instant coping tips */}
                <Box sx={{ my: 2 }}>
                    <Typography variant="subtitle2" fontWeight="600" sx={{ mb: 1.5 }}>💡 Coping Suggestions for You</Typography>
                    {tips.map((t, i) => (
                        <Box key={i} sx={{ p: 1.5, mb: 1, borderRadius: 2, border: `1px solid ${tierColor}40`, bgcolor: `${tierColor}08` }}>
                            <Typography variant="body2" fontWeight="600" sx={{ color: tierColor }}>{t.title}</Typography>
                            <Typography variant="body2" color="text.secondary">{t.tip}</Typography>
                        </Box>
                    ))}
                </Box>

                <TextField fullWidth multiline rows={2} placeholder="What is causing your stress today? (optional)" value={note} onChange={(e) => setNote(e.target.value)} sx={{ mb: 2 }} />
                <Button variant="contained" size="large" fullWidth onClick={handleLog} disabled={loading}
                    sx={{ bgcolor: tierColor, '&:hover': { filter: 'brightness(0.9)' } }}
                    startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <Activity size={18} />}>
                    {loading ? 'Saving...' : 'Log Stress Level'}
                </Button>
            </Paper>

            {history.length > 0 && (
                <Paper sx={{ p: 3 }}>
                    <Typography variant="subtitle1" fontWeight="600" gutterBottom>Recent Stress Logs</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.2 }}>
                        {history.slice(0, 5).map((e, i) => {
                            const t = e.stressLevel <= 3 ? 'low' : e.stressLevel <= 6 ? 'medium' : 'high';
                            const c = { low: '#2A9D8F', medium: '#E9C46A', high: '#E76F51' }[t];
                            return (
                                <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                                    <Zap size={22} color={c} />
                                    <Box sx={{ flexGrow: 1 }}>
                                        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                                            <Chip label={`${e.stressLevel}/10`} size="small" sx={{ bgcolor: c, color: '#fff', fontWeight: 700 }} />
                                            <Typography variant="caption" color="text.secondary">{new Date(e.loggedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Typography>
                                        </Box>
                                        {e.note && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>{e.note}</Typography>}
                                    </Box>
                                </Box>
                            );
                        })}
                    </Box>
                </Paper>
            )}
            <Snackbar open={snackbar.open} autoHideDuration={3000} onClose={() => setSnackbar(s => ({ ...s, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
                <Alert severity={snackbar.severity} variant="filled" onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
            </Snackbar>
        </>
    );
};

// ─── Breathing Exercise ───
const BREATHING_PATTERNS = {
    box:  { label: 'Box Breathing', desc: 'Reduces anxiety & improves focus', phases: [{ name: 'Inhale', dur: 4 }, { name: 'Hold', dur: 4 }, { name: 'Exhale', dur: 4 }, { name: 'Hold', dur: 4 }] },
    '478':{ label: '4-7-8 Breathing', desc: 'Promotes sleep & deep calm', phases: [{ name: 'Inhale', dur: 4 }, { name: 'Hold', dur: 7 }, { name: 'Exhale', dur: 8 }] },
    calm: { label: 'Calm Breathing', desc: 'Simple, steady relaxation', phases: [{ name: 'Inhale', dur: 5 }, { name: 'Exhale', dur: 5 }] },
};

const BreathingExercise = () => {
    const [pattern, setPattern] = useState('box');
    const [active, setActive] = useState(false);
    const [phaseIdx, setPhaseIdx] = useState(0);
    const [countdown, setCountdown] = useState(0);
    const [cycles, setCycles] = useState(0);
    const timerRef = useRef(null);

    const phases = BREATHING_PATTERNS[pattern].phases;
    const currentPhase = phases[phaseIdx];

    const phaseColors = { Inhale: '#2A9D8F', Hold: '#264653', Exhale: '#E76F51' };
    const phaseColor = phaseColors[currentPhase?.name] || '#2A9D8F';
    const circleScale = active ? (currentPhase?.name === 'Inhale' ? 1 : currentPhase?.name === 'Exhale' ? 0.55 : phaseIdx % 2 === 0 ? 1 : 0.55) : 0.55;

    useEffect(() => {
        if (!active) { clearInterval(timerRef.current); return; }
        setCountdown(phases[0].dur);
        setPhaseIdx(0);
    }, [active, pattern]);

    useEffect(() => {
        if (!active) return;
        clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
            setCountdown(prev => {
                if (prev <= 1) {
                    setPhaseIdx(pi => {
                        const next = (pi + 1) % phases.length;
                        if (next === 0) setCycles(c => c + 1);
                        setCountdown(phases[next].dur);
                        return next;
                    });
                    return phases[(phaseIdx + 1) % phases.length].dur;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timerRef.current);
    }, [active, phaseIdx, phases]);

    const handleStop = () => { setActive(false); setPhaseIdx(0); setCountdown(0); setCycles(0); };

    return (
        <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight="600" gutterBottom>🌬️ Guided Breathing</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>Choose a technique and follow the visual guide to calm your mind.</Typography>

            {/* Pattern selector */}
            <Box sx={{ display: 'flex', gap: 1.5, mb: 3, flexWrap: 'wrap' }}>
                {Object.entries(BREATHING_PATTERNS).map(([key, val]) => (
                    <Card key={key} onClick={() => { if (!active) setPattern(key); }}
                        sx={{ flex: 1, minWidth: 130, cursor: active ? 'default' : 'pointer', border: pattern === key ? '2px solid #2A9D8F' : '2px solid transparent', transition: '0.2s', opacity: active && pattern !== key ? 0.4 : 1 }}>
                        <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                            <Typography variant="subtitle2" fontWeight="700">{val.label}</Typography>
                            <Typography variant="caption" color="text.secondary">{val.desc}</Typography>
                            <Box sx={{ display: 'flex', gap: 0.5, mt: 0.5, flexWrap: 'wrap' }}>
                                {val.phases.map((p, i) => <Chip key={i} label={`${p.name} ${p.dur}s`} size="small" sx={{ fontSize: '0.65rem', height: 18 }} />)}
                            </Box>
                        </CardContent>
                    </Card>
                ))}
            </Box>

            {/* Animated circle */}
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', my: 3 }}>
                <Box sx={{ position: 'relative', width: 200, height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {/* Outer pulse ring */}
                    <Box sx={{ position: 'absolute', width: 200, height: 200, borderRadius: '50%', border: `3px solid ${phaseColor}40` }} />
                    {/* Main breathing circle */}
                    <Box sx={{
                        width: 140, height: 140, borderRadius: '50%',
                        bgcolor: `${phaseColor}20`,
                        border: `4px solid ${phaseColor}`,
                        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        transform: `scale(${circleScale})`,
                        transition: active ? `transform ${currentPhase?.dur || 4}s ease-in-out` : 'transform 0.5s',
                        boxShadow: `0 0 30px ${phaseColor}40`,
                    }}>
                        <Typography variant="h4" fontWeight="bold" sx={{ color: phaseColor, lineHeight: 1 }}>
                            {active ? countdown : ''}
                        </Typography>
                        <Typography variant="caption" sx={{ color: phaseColor, fontWeight: 600 }}>
                            {active ? currentPhase?.name : 'Ready'}
                        </Typography>
                    </Box>
                </Box>

                {active && (
                    <Box sx={{ textAlign: 'center', mt: 1 }}>
                        <Typography variant="body2" color="text.secondary">Cycles completed: <strong>{cycles}</strong></Typography>
                    </Box>
                )}

                <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                    {!active ? (
                        <Button variant="contained" size="large" onClick={() => setActive(true)}
                            sx={{ bgcolor: '#2A9D8F', '&:hover': { bgcolor: '#21867a' }, px: 4 }}>
                            <Wind size={18} style={{ marginRight: 8 }} /> Start Breathing
                        </Button>
                    ) : (
                        <Button variant="outlined" color="error" size="large" onClick={handleStop}>Stop</Button>
                    )}
                </Box>
            </Box>

            {/* Phase progress bar */}
            {active && (
                <Box sx={{ mt: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="caption" color="text.secondary">{currentPhase?.name}</Typography>
                        <Typography variant="caption" color="text.secondary">{countdown}s remaining</Typography>
                    </Box>
                    <LinearProgress variant="determinate"
                        value={((currentPhase?.dur - countdown) / currentPhase?.dur) * 100}
                        sx={{ height: 8, borderRadius: 4, bgcolor: `${phaseColor}20`, '& .MuiLinearProgress-bar': { bgcolor: phaseColor } }} />
                    <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1, mt: 1.5 }}>
                        {phases.map((p, i) => (
                            <Chip key={i} label={`${p.name} ${p.dur}s`} size="small"
                                sx={{ bgcolor: i === phaseIdx ? phaseColor : 'action.hover', color: i === phaseIdx ? '#fff' : 'text.secondary', fontWeight: i === phaseIdx ? 700 : 400 }} />
                        ))}
                    </Box>
                </Box>
            )}
        </Paper>
    );
};

// ─── Recommended Activities ───
const ACTIVITIES = [
    { title: '5-Min Meditation', desc: 'Quick stress relief breathing session', icon: <Wind size={22} />, color: '#2A9D8F', tip: 'Find a quiet spot, close your eyes, and focus only on your breath for 5 minutes.' },
    { title: 'Sleep Hygiene Tips', desc: 'For deeper, more restful sleep', icon: <Moon size={22} />, color: '#264653', tip: 'Avoid screens 1 hour before bed. Keep room cool (18-20°C). Sleep & wake at the same time.' },
    { title: 'Gratitude Journal', desc: 'Shift focus to the positive', icon: <Heart size={22} />, color: '#E76F51', tip: 'Write 3 specific things you are grateful for today. The more specific, the better.' },
];

const RecommendedActivities = () => {
    const [expanded, setExpanded] = useState(null);
    return (
        <Paper sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight="600" gutterBottom>💡 Wellness Activities</Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {ACTIVITIES.map((item) => (
                    <Box key={item.title}>
                        <Box onClick={() => setExpanded(expanded === item.title ? null : item.title)}
                            sx={{ display: 'flex', alignItems: 'center', p: 1.5, borderRadius: 2, cursor: 'pointer', border: '1px solid', borderColor: expanded === item.title ? item.color : 'divider', transition: '0.2s', '&:hover': { bgcolor: 'action.hover' } }}>
                            <Box sx={{ width: 44, height: 44, borderRadius: '10px', bgcolor: `${item.color}20`, color: item.color, display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 2, flexShrink: 0 }}>{item.icon}</Box>
                            <Box sx={{ flexGrow: 1 }}>
                                <Typography variant="body1" fontWeight="600">{item.title}</Typography>
                                <Typography variant="body2" color="text.secondary">{item.desc}</Typography>
                            </Box>
                        </Box>
                        {expanded === item.title && (
                            <Box sx={{ mx: 1, mt: -0.5, p: 2, bgcolor: `${item.color}10`, borderRadius: '0 0 8px 8px', border: `1px solid ${item.color}40`, borderTop: 'none' }}>
                                <Typography variant="body2" sx={{ color: item.color, fontWeight: 600 }}>How to do it:</Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{item.tip}</Typography>
                            </Box>
                        )}
                    </Box>
                ))}
            </Box>
        </Paper>
    );
};

// ─── Wellness Chatbot ───
const WellnessChatbot = ({ userId }) => {
    const [messages, setMessages] = useState([{
        role: 'assistant',
        content: "Hi! 👋 I'm your CareWell wellness coach powered by AI. I'm here to help with mental health, stress, sleep, fitness motivation, or just a chat. How are you feeling today?",
    }]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const bottomRef = useRef(null);

    useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

    const handleSend = async () => {
        const trimmed = input.trim();
        if (!trimmed || loading) return;
        const userMsg = { role: 'user', content: trimmed };
        const updated = [...messages, userMsg];
        setMessages(updated);
        setInput('');
        setLoading(true);
        try {
            const data = await sendWellnessChat(userId, trimmed, updated.slice(1, -1));
            setMessages(prev => [...prev, { role: 'assistant', content: data.reply }]);
        } catch {
            setMessages(prev => [...prev, { role: 'assistant', content: "I'm sorry, I couldn't connect right now. Please try again." }]);
        } finally { setLoading(false); }
    };

    const suggestions = [
        "What's my BMI?",
        "Analyze my workout progress",
        "Show my current workout plan",
        "How are my sleep & stress trends?",
        "Am I hitting my calorie goals?",
        "What exercises am I doing this week?",
        'How can I reduce stress?',
        'Tips for better sleep?',
    ];
    const [showSuggestions, setShowSuggestions] = useState(true);

    return (
        <Paper sx={{ display: 'flex', flexDirection: 'column', height: 560, borderRadius: 3, overflow: 'hidden' }}>
            <Box sx={{ px: 3, py: 2, background: 'linear-gradient(135deg, #2A9D8F 0%, #264653 100%)', display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', width: 36, height: 36 }}><Bot size={20} color="#fff" /></Avatar>
                <Box>
                    <Typography variant="subtitle1" fontWeight="700" color="#fff">Wellness Coach</Typography>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>Powered by Gemini AI</Typography>
                </Box>
                <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#4CAF50' }} />
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>Online</Typography>
                </Box>
            </Box>

            <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 2, py: 2, bgcolor: 'grey.50' }}>
                {messages.map((msg, idx) => (
                    <Box key={idx} sx={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', mb: 1.5, alignItems: 'flex-end', gap: 1 }}>
                        {msg.role === 'assistant' && <Avatar sx={{ width: 28, height: 28, bgcolor: '#2A9D8F', mb: 0.5 }}><Bot size={16} color="#fff" /></Avatar>}
                        <Box sx={{ maxWidth: '75%', px: 2, py: 1.5, borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px', bgcolor: msg.role === 'user' ? '#2A9D8F' : '#fff', color: msg.role === 'user' ? '#fff' : 'text.primary', boxShadow: 1 }}>
                            <Typography variant="body2" sx={{ lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{msg.content}</Typography>
                        </Box>
                        {msg.role === 'user' && <Avatar sx={{ width: 28, height: 28, bgcolor: '#264653', mb: 0.5 }}><User size={16} color="#fff" /></Avatar>}
                    </Box>
                ))}
                {loading && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                        <Avatar sx={{ width: 28, height: 28, bgcolor: '#2A9D8F' }}><Bot size={16} color="#fff" /></Avatar>
                        <Box sx={{ px: 2, py: 1.5, borderRadius: '18px 18px 18px 4px', bgcolor: '#fff', boxShadow: 1 }}>
                            <Box sx={{ display: 'flex', gap: 0.5 }}>
                                {[0, 1, 2].map(i => <Box key={i} sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: '#2A9D8F', animation: 'bounce 1.2s infinite', animationDelay: `${i * 0.2}s`, '@keyframes bounce': { '0%,80%,100%': { transform: 'scale(0.8)', opacity: 0.5 }, '40%': { transform: 'scale(1.2)', opacity: 1 } } }} />)}
                            </Box>
                        </Box>
                    </Box>
                )}
                <div ref={bottomRef} />
            </Box>

            {showSuggestions && (
                <Box sx={{ px: 2, py: 1, bgcolor: 'grey.50', borderTop: '1px solid', borderColor: 'divider' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>💡 Ask about your data</Typography>
                        <Typography variant="caption" sx={{ cursor: 'pointer', color: 'text.secondary', '&:hover': { color: '#2A9D8F' } }} onClick={() => setShowSuggestions(false)}>hide</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap' }}>
                        {suggestions.map(q => (
                            <Chip key={q} label={q} size="small"
                                onClick={() => setInput(q)}
                                sx={{ cursor: 'pointer', fontSize: '0.72rem', '&:hover': { bgcolor: '#2A9D8F', color: '#fff' } }} />
                        ))}
                    </Box>
                </Box>
            )}
            <Divider />
            <Box sx={{ px: 2, py: 1.5, display: 'flex', gap: 1, bgcolor: '#fff', alignItems: 'flex-end' }}>
                <TextField fullWidth multiline maxRows={3} placeholder="Ask your wellness coach anything..." value={input} onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                    variant="outlined" size="small" sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }} />
                <Button variant="contained" onClick={handleSend} disabled={!input.trim() || loading}
                    sx={{ minWidth: 44, width: 44, height: 44, borderRadius: '50%', p: 0, bgcolor: '#2A9D8F', '&:hover': { bgcolor: '#21867a' } }}>
                    <Send size={18} />
                </Button>
            </Box>
        </Paper>
    );
};

// ─── Main Wellness Page ───
const Wellness = () => {
    const { user } = useAuth();
    const [tab, setTab] = useState(0);
    const [stats, setStats] = useState({ avgMood: 0, avgSleep: 0, avgStress: 0, streak: 0, trend: [] });

    const fetchStats = useCallback(async () => {
        if (!user?.id) return;
        try { setStats(await getWellnessStats(user.id)); } catch {}
    }, [user?.id]);

    useEffect(() => { fetchStats(); }, [fetchStats]);

    return (
        <Box maxWidth="xl">
            <Box sx={{ mb: 3 }}>
                <Typography variant="h4" fontWeight="bold" gutterBottom>Mental Wellness</Typography>
                <Typography variant="body1" color="text.secondary">Track your mood, sleep & stress — breathe, chat, and find your balance</Typography>
            </Box>

            <WellnessStatCards stats={stats} />

            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 1 }}>
                <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto">
                    <Tab label="😊 Mood" />
                    <Tab label="🌙 Sleep" />
                    <Tab label="⚡ Stress" />
                    <Tab label="🌬️ Breathe" />
                    <Tab label="📈 Insights" />
                    <Tab label="💬 Chat" />
                </Tabs>
            </Box>

            <TabPanel value={tab} index={0}>
                <Grid container spacing={3}>
                    <Grid item xs={12} md={6}><MoodTracker userId={user?.id} onLogged={fetchStats} /></Grid>
                    <Grid item xs={12} md={6}><RecommendedActivities /></Grid>
                </Grid>
            </TabPanel>

            <TabPanel value={tab} index={1}>
                <Grid container spacing={3}>
                    <Grid item xs={12} md={7}><SleepTracker userId={user?.id} onLogged={fetchStats} /></Grid>
                    <Grid item xs={12} md={5}>
                        <Paper sx={{ p: 3 }}>
                            <Typography variant="h6" fontWeight="600" gutterBottom>😴 Sleep Tips</Typography>
                            {[
                                { t: 'Consistent schedule', d: 'Go to bed and wake up at the same time every day, even on weekends.' },
                                { t: 'No screens before bed', d: 'Blue light suppresses melatonin. Stop screens 60 min before sleep.' },
                                { t: 'Cool room (18-20°C)', d: 'A cooler room helps your body temperature drop, signaling it\'s time to sleep.' },
                                { t: 'Avoid caffeine after 2pm', d: 'Caffeine has a 5-6 hour half-life and can delay sleep onset.' },
                                { t: 'Limit naps to 20 min', d: 'Long naps can disrupt nighttime sleep quality.' },
                            ].map((s, i) => (
                                <Box key={i} sx={{ display: 'flex', gap: 1.5, mb: 1.5, p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                                    <Box sx={{ minWidth: 24, height: 24, borderRadius: '50%', bgcolor: '#264653', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <Typography sx={{ color: '#fff', fontSize: '0.75rem', fontWeight: 700 }}>{i + 1}</Typography>
                                    </Box>
                                    <Box>
                                        <Typography variant="body2" fontWeight="600">{s.t}</Typography>
                                        <Typography variant="body2" color="text.secondary">{s.d}</Typography>
                                    </Box>
                                </Box>
                            ))}
                        </Paper>
                    </Grid>
                </Grid>
            </TabPanel>

            <TabPanel value={tab} index={2}>
                <Grid container spacing={3}>
                    <Grid item xs={12} md={7}><StressTracker userId={user?.id} onLogged={fetchStats} /></Grid>
                    <Grid item xs={12} md={5}>
                        <Paper sx={{ p: 3 }}>
                            <Typography variant="h6" fontWeight="600" gutterBottom>🧘 Stress Management</Typography>
                            {[
                                { t: 'Identify your triggers', d: 'Journal what situations consistently raise your stress to find patterns.' },
                                { t: 'Exercise regularly', d: 'Even a 20-min walk lowers cortisol and boosts endorphins significantly.' },
                                { t: 'Time blocking', d: 'Schedule tasks with fixed time slots to reduce decision fatigue and overwhelm.' },
                                { t: 'Set boundaries', d: 'Learn to say no. Protecting your energy is not selfish — it\'s necessary.' },
                                { t: 'Social connection', d: 'Talking to a friend for 10 minutes can significantly reduce perceived stress.' },
                            ].map((s, i) => (
                                <Box key={i} sx={{ display: 'flex', gap: 1.5, mb: 1.5, p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                                    <Box sx={{ minWidth: 24, height: 24, borderRadius: '50%', bgcolor: '#E76F51', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <Typography sx={{ color: '#fff', fontSize: '0.75rem', fontWeight: 700 }}>{i + 1}</Typography>
                                    </Box>
                                    <Box>
                                        <Typography variant="body2" fontWeight="600">{s.t}</Typography>
                                        <Typography variant="body2" color="text.secondary">{s.d}</Typography>
                                    </Box>
                                </Box>
                            ))}
                        </Paper>
                    </Grid>
                </Grid>
            </TabPanel>

            <TabPanel value={tab} index={3}>
                <Grid container spacing={3}>
                    <Grid item xs={12} md={7}><BreathingExercise /></Grid>
                    <Grid item xs={12} md={5}>
                        <Paper sx={{ p: 3 }}>
                            <Typography variant="h6" fontWeight="600" gutterBottom>🧠 Why Breathe?</Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                Controlled breathing activates your parasympathetic nervous system — the "rest and digest" mode that counteracts stress responses.
                            </Typography>
                            {[
                                { t: 'Box Breathing', d: 'Used by Navy SEALs and elite athletes to achieve peak performance under pressure.' },
                                { t: '4-7-8 Technique', d: 'Developed by Dr. Andrew Weil. Most effective for anxiety and falling asleep fast.' },
                                { t: 'Calm Breathing', d: 'Equal inhale/exhale ratio. Best for beginners or daily relaxation maintenance.' },
                            ].map((s, i) => (
                                <Box key={i} sx={{ mb: 1.5, p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                                    <Typography variant="body2" fontWeight="600" color="#2A9D8F">{s.t}</Typography>
                                    <Typography variant="body2" color="text.secondary">{s.d}</Typography>
                                </Box>
                            ))}
                        </Paper>
                    </Grid>
                </Grid>
            </TabPanel>

            <TabPanel value={tab} index={4}>
                <MoodTrendChart trend={stats.trend || []} />
                <Grid container spacing={2}>
                    <Grid item xs={12} md={4}>
                        <Paper sx={{ p: 2.5, textAlign: 'center', borderTop: '3px solid #2A9D8F' }}>
                            <Typography variant="h3" fontWeight="bold" color="#2A9D8F">{stats.avgMood || '—'}</Typography>
                            <Typography variant="body2" color="text.secondary">Average Mood Score</Typography>
                            <LinearProgress variant="determinate" value={(stats.avgMood || 0) * 10} sx={{ mt: 1, height: 8, borderRadius: 4, bgcolor: '#2A9D8F20', '& .MuiLinearProgress-bar': { bgcolor: '#2A9D8F' } }} />
                        </Paper>
                    </Grid>
                    <Grid item xs={12} md={4}>
                        <Paper sx={{ p: 2.5, textAlign: 'center', borderTop: '3px solid #264653' }}>
                            <Typography variant="h3" fontWeight="bold" color="#264653">{stats.avgSleep || '—'}</Typography>
                            <Typography variant="body2" color="text.secondary">Average Sleep (hours)</Typography>
                            <LinearProgress variant="determinate" value={Math.min(((stats.avgSleep || 0) / 9) * 100, 100)} sx={{ mt: 1, height: 8, borderRadius: 4, bgcolor: '#26465320', '& .MuiLinearProgress-bar': { bgcolor: '#264653' } }} />
                        </Paper>
                    </Grid>
                    <Grid item xs={12} md={4}>
                        <Paper sx={{ p: 2.5, textAlign: 'center', borderTop: '3px solid #E76F51' }}>
                            <Typography variant="h3" fontWeight="bold" color="#E76F51">{stats.avgStress || '—'}</Typography>
                            <Typography variant="body2" color="text.secondary">Average Stress Level</Typography>
                            <LinearProgress variant="determinate" value={(stats.avgStress || 0) * 10} sx={{ mt: 1, height: 8, borderRadius: 4, bgcolor: '#E76F5120', '& .MuiLinearProgress-bar': { bgcolor: '#E76F51' } }} />
                        </Paper>
                    </Grid>
                </Grid>
                {stats.totalLogs === 0 && (
                    <Box sx={{ textAlign: 'center', mt: 4 }}>
                        <Typography color="text.secondary">No data yet. Start logging your mood, sleep, and stress to see insights here.</Typography>
                    </Box>
                )}
            </TabPanel>

            <TabPanel value={tab} index={5}>
                <Grid container spacing={3}>
                    <Grid item xs={12} md={8}><WellnessChatbot userId={user?.id} /></Grid>
                    <Grid item xs={12} md={4}>
                        <Paper sx={{ p: 3 }}>
                            <Typography variant="h6" fontWeight="600" gutterBottom>💬 What can I ask?</Typography>
                            {[
                                'How to manage work stress?',
                                'Tips for better sleep tonight',
                                'I feel anxious — what should I do?',
                                'How does exercise affect mood?',
                                'Recommend a relaxation technique',
                                'How to build a meditation habit?',
                                'I feel lonely and unmotivated',
                                'How to deal with burnout?',
                            ].map((q, i) => (
                                <Typography key={i} variant="body2" sx={{ p: 1, mb: 0.5, borderRadius: 1, bgcolor: 'action.hover', cursor: 'default', fontSize: '0.82rem' }}>
                                    💬 {q}
                                </Typography>
                            ))}
                            <Alert severity="info" sx={{ mt: 2, fontSize: '0.78rem' }}>
                                The AI coach uses your real mood, workout, and nutrition data to personalise its responses.
                            </Alert>
                        </Paper>
                    </Grid>
                </Grid>
            </TabPanel>
        </Box>
    );
};

export default Wellness;

