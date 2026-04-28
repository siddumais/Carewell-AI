import React, { useState, useEffect } from 'react';
import {
    Box,
    Grid,
    Paper,
    Typography,
    Card,
    CardContent,
    IconButton,
    Button,
} from '@mui/material';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    AreaChart,
    Area,
} from 'recharts';
import {
    Activity,
    Flame,
    Trophy,
    ArrowRight,
    TrendingUp,
    Calendar,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getStats, getWeeklyStats, getPlan } from '../services/api';

const DEFAULT_WEEKLY = [
    { name: 'Mon', calories: 0, duration: 0 },
    { name: 'Tue', calories: 0, duration: 0 },
    { name: 'Wed', calories: 0, duration: 0 },
    { name: 'Thu', calories: 0, duration: 0 },
    { name: 'Fri', calories: 0, duration: 0 },
    { name: 'Sat', calories: 0, duration: 0 },
    { name: 'Sun', calories: 0, duration: 0 },
];

const StatCard = ({ title, value, unit, icon, color, trend }) => (
    <Card sx={{ height: '100%', position: 'relative', overflow: 'visible' }}>
        <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Box
                    sx={{
                        width: 48,
                        height: 48,
                        borderRadius: '12px',
                        bgcolor: `${color}15`,
                        color: color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    {icon}
                </Box>
                {trend && (
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            color: 'success.main',
                            bgcolor: 'success.lighter',
                            px: 1,
                            borderRadius: 1,
                            height: 24,
                        }}
                    >
                        <TrendingUp size={14} style={{ marginRight: 4 }} />
                        <Typography variant="caption" fontWeight="600">
                            {trend}
                        </Typography>
                    </Box>
                )}
            </Box>
            <Typography variant="h4" fontWeight="bold" sx={{ mb: 0.5 }}>
                {value}
                <Typography component="span" variant="body1" color="text.secondary" sx={{ ml: 1 }}>
                    {unit}
                </Typography>
            </Typography>
            <Typography variant="body2" color="text.secondary">
                {title}
            </Typography>
        </CardContent>
    </Card>
);

const Dashboard = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [stats, setStats] = useState({
        workoutsCompleted: 0,
        caloriesBurned: 0,
        activeMinutes: 0,
        streak: 0
    });
    const [weeklyData, setWeeklyData] = useState(DEFAULT_WEEKLY);
    const [upcomingDays, setUpcomingDays] = useState([]);

    useEffect(() => {
        const fetchStats = async () => {
            if (user?.id) {
                try {
                    const [statsData, weeklyRes, planRes] = await Promise.all([
                        getStats(user.id),
                        getWeeklyStats(user.id),
                        getPlan(user.id),
                    ]);
                    setStats(statsData);
                    if (weeklyRes && weeklyRes.length > 0) setWeeklyData(weeklyRes);
                    if (planRes?.schedule) {
                        // Find the first incomplete day and show next 4 days from there
                        const schedule = planRes.schedule;
                        const firstPending = schedule.findIndex(d => !d.completed);
                        const start = firstPending >= 0 ? firstPending : 0;
                        setUpcomingDays(schedule.slice(start, start + 4));
                    }
                } catch (error) {
                    console.error("Error fetching stats:", error);
                }
            }
        };
        fetchStats();
    }, [user]);

    return (
        <Box maxWidth="xl">
            <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                    <Typography variant="h4" fontWeight="bold" gutterBottom>
                        Dashboard
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                        Here's your daily activity summary
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    endIcon={<ArrowRight />}
                    onClick={() => navigate('/workout')}
                >
                    Start Workout
                </Button>
            </Box>

            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Calories Burned"
                        value={stats.caloriesBurned}
                        unit="kcal"
                        icon={<Flame size={24} />}
                        color="#FF5722"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Active Minutes"
                        value={stats.activeMinutes}
                        unit="min"
                        icon={<Activity size={24} />}
                        color="#2A9D8F"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Workouts"
                        value={stats.workoutsCompleted}
                        unit="sessions"
                        icon={<Trophy size={24} />}
                        color="#FFC107"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard
                        title="Streak"
                        value={stats.streak}
                        unit="days"
                        icon={<Calendar size={24} />}
                        color="#9C27B0"
                    />
                </Grid>
            </Grid>

            <Grid container spacing={3}>
                <Grid item xs={12} md={8}>
                    <Paper sx={{ p: 3, height: 400 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
                            <Typography variant="h6" fontWeight="600">
                                Activity Overview
                            </Typography>
                            <Button size="small">Weekly View</Button>
                        </Box>
                        <ResponsiveContainer width="100%" height="85%">
                            <AreaChart data={weeklyData}>
                                <defs>
                                    <linearGradient id="colorCalories" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#2A9D8F" stopOpacity={0.2} />
                                        <stop offset="95%" stopColor="#2A9D8F" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E0E0E0" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                                <YAxis axisLine={false} tickLine={false} />
                                <Tooltip />
                                <Area
                                    type="monotone"
                                    dataKey="calories"
                                    stroke="#2A9D8F"
                                    strokeWidth={3}
                                    fillOpacity={1}
                                    fill="url(#colorCalories)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>

                <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 3, height: 400, overflowY: 'auto' }}>
                        <Typography variant="h6" fontWeight="600" sx={{ mb: 3 }}>
                            Upcoming Schedule
                        </Typography>
                        {upcomingDays.length === 0 ? (
                            <Box sx={{ textAlign: 'center', mt: 4 }}>
                                <Typography color="text.secondary" variant="body2">No plan found. Generate a workout plan first!</Typography>
                                <Button variant="outlined" size="small" sx={{ mt: 2 }} onClick={() => navigate('/workout')}>Go to Plan</Button>
                            </Box>
                        ) : upcomingDays.map((day, index) => {
                            const isRest = day.isRestDay;
                            const focusType = day.focus || (isRest ? 'Rest' : 'Workout');
                            const typeColors = {
                                'Cardio': '#2A9D8F', 'Strength': '#E76F51', 'Rest': '#9C27B0',
                                'HIIT': '#FF5722', 'Flexibility': '#4CAF50',
                            };
                            const color = typeColors[focusType] || '#264653';
                            const label = index === 0 ? 'Today' : index === 1 ? 'Tomorrow' : `Day ${day.day}`;
                            const exerciseCount = day.exercises?.length || 0;
                            return (
                                <Box
                                    key={day.day}
                                    onClick={() => !isRest && navigate(`/session?day=${day.day}`)}
                                    sx={{
                                        display: 'flex', alignItems: 'center', p: 2, mb: 1.5,
                                        borderRadius: 2, bgcolor: 'background.default',
                                        cursor: isRest ? 'default' : 'pointer',
                                        border: index === 0 ? `1.5px solid ${color}` : '1.5px solid transparent',
                                        '&:hover': !isRest ? { bgcolor: `${color}15` } : {},
                                        opacity: day.completed ? 0.5 : 1,
                                    }}
                                >
                                    <Box sx={{
                                        width: 40, height: 40, borderRadius: '50%',
                                        bgcolor: `${color}20`, display: 'flex', alignItems: 'center',
                                        justifyContent: 'center', mr: 2, color, fontWeight: 'bold', fontSize: '0.85rem', flexShrink: 0,
                                    }}>
                                        {isRest ? '😴' : focusType[0]}
                                    </Box>
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography variant="subtitle2" fontWeight="600" noWrap>
                                            {isRest ? 'Rest & Recovery' : `${focusType} — Day ${day.day}`}
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            {label}{!isRest ? ` · ${exerciseCount} exercises` : ''}{day.completed ? ' ✅' : ''}
                                        </Typography>
                                    </Box>
                                    {!isRest && !day.completed && (
                                        <ArrowRight size={16} color={color} style={{ flexShrink: 0 }} />
                                    )}
                                </Box>
                            );
                        })}
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
};

export default Dashboard;
