import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Box,
    Typography,
    Grid,
    Card,
    CardMedia,
    CardContent,
    CardActions,
    Button,
    Chip,
    LinearProgress,
    CircularProgress,
    Alert,
    TextField,
    MenuItem,
    Select,
    FormControl,
    InputLabel,
} from '@mui/material';
import { Play, Clock, Activity, RefreshCw, CheckCircle } from 'lucide-react';
import { getRecommendation, getPlan } from '../services/api';
import { useAuth } from '../context/AuthContext';

const DIFF_COLORS = {
    beginner:     '#2A9D8F',
    intermediate: '#E9C46A',
    advanced:     '#E76F51',
    rest:         '#9C27B0',
    default:      '#264653',
};

const WorkoutPlan = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [recommendation, setRecommendation] = useState(null);
    const [error, setError] = useState(null);
    const [days, setDays] = useState(7);
    const [customDays, setCustomDays] = useState('');

    const fetchPlan = async (regenerate = false) => {
        setLoading(true);
        setError(null);
        console.log("Fetching plan...", { regenerate, userId: user?.id });
        try {
            // If not regenerating, try to fetch existing plan first
            if (!regenerate) {
                const existingPlan = await getPlan(user?.id);
                if (existingPlan) {
                    setRecommendation(existingPlan);
                    setLoading(false);
                    return;
                }
                // If no plan exists and not regenerating, stop here (show empty state)
                setRecommendation(null);
                setLoading(false);
                return;
            }

            // Only generate if explicitly requested (regenerate = true)
            const profileData = {
                userId: user?.id, // Send user ID for persistence
                sex: 'Male', // Should come from profile
                age: 25,
                height: 175,
                weight: 70,
                hypertension: 'No',
                diabetes: 'No',
                activityLevel: 'Beginner',
                fitnessGoal: user?.fitnessGoal || 'Weight Loss',
                fitnessType: 'Cardio',
                days: customDays ? parseInt(customDays) : days,
                regenerate: regenerate
            };

            const data = await getRecommendation(profileData);
            console.log("Plan data received:", data);

            if (!data || !data.schedule) {
                console.error("Invalid plan data received:", data);
                setError("Received empty plan from server.");
            }

            setRecommendation(data); // Store the full data object
        } catch (err) {
            console.error("Error in fetchPlan:", err);
            setError('Could not load AI recommendation.');
            setRecommendation(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user) {
            fetchPlan(false); // Fetch existing plan on load
        }
    }, [user]);

    const handleRegenerate = () => {
        fetchPlan(true);
    };

    return (
        <Box maxWidth="xl">
            <Box sx={{ mb: 4 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h4" fontWeight="bold">
                        Today's Workout
                    </Typography>
                    {recommendation && (
                        <Button
                            variant="outlined"
                            startIcon={<RefreshCw size={18} />}
                            onClick={handleRegenerate}
                            disabled={loading}
                        >
                            Regenerate Plan
                        </Button>
                    )}
                </Box>

                <Box sx={{ display: 'flex', gap: 2, mb: 3, alignItems: 'center' }}>
                    <FormControl size="small" sx={{ minWidth: 120 }}>
                        <InputLabel>Duration</InputLabel>
                        <Select
                            value={days}
                            label="Duration"
                            onChange={(e) => {
                                setDays(e.target.value);
                                setCustomDays('');
                            }}
                        >
                            <MenuItem value={3}>3 Days</MenuItem>
                            <MenuItem value={7}>7 Days</MenuItem>
                            <MenuItem value={14}>14 Days</MenuItem>
                            <MenuItem value={30}>30 Days</MenuItem>
                        </Select>
                    </FormControl>
                    <Typography variant="body2">OR</Typography>
                    <TextField
                        label="Custom Days"
                        type="number"
                        size="small"
                        value={customDays}
                        onChange={(e) => setCustomDays(e.target.value)}
                        sx={{ width: 120 }}
                    />
                </Box>

                {loading ? (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <CircularProgress size={20} />
                        <Typography color="text.secondary">AI is generating your plan...</Typography>
                    </Box>
                ) : recommendation ? (
                    <>
                        <Typography variant="h6" color="primary" gutterBottom>
                            Your Personalized Plan
                        </Typography>
                        <Typography variant="body1" color="text.secondary" gutterBottom>
                            {recommendation?.days} Day Plan • {user?.fitnessGoal || "General Fitness"}
                        </Typography>
                    </>
                ) : (
                    <Box sx={{ textAlign: 'center', py: 8, bgcolor: 'background.paper', borderRadius: 2, boxShadow: 1 }}>
                        <Typography variant="h5" gutterBottom fontWeight="bold">
                            No Workout Plan Found
                        </Typography>
                        <Typography color="text.secondary" sx={{ mb: 4 }}>
                            Generate a personalized workout plan to get started with your fitness journey.
                        </Typography>
                        <Button
                            variant="contained"
                            size="large"
                            onClick={handleRegenerate}
                            startIcon={<RefreshCw />}
                        >
                            Generate Plan
                        </Button>
                    </Box>
                )}

                {error && (
                    <Alert severity="warning" sx={{ mt: 2, mb: 2 }}>
                        {error}
                    </Alert>
                )}

                {recommendation && (() => {
                    const completed = recommendation?.schedule?.filter(d => d.completed).length || 0;
                    const total     = recommendation?.schedule?.length || 1;
                    const pct       = Math.round((completed / total) * 100);
                    return (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 2 }}>
                            <Box sx={{ flexGrow: 1, maxWidth: 300 }}>
                                <LinearProgress variant="determinate" value={pct} sx={{ height: 8, borderRadius: 4 }} />
                            </Box>
                            <Typography variant="caption" color="text.secondary">
                                {completed}/{total} Days Completed ({pct}%)
                            </Typography>
                        </Box>
                    );
                })()}
            </Box>

            <Grid container spacing={3}>
                {/* Render Daily Schedule from Backend */}
                {recommendation?.schedule?.map((dayPlan) => (
                    <Grid item xs={12} sm={6} md={4} key={dayPlan.day}>
                        <Card
                            sx={{
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                                transition: 'transform 0.2s',
                                '&:hover': {
                                    transform: 'translateY(-4px)',
                                    boxShadow: 4,
                                },
                            }}
                        >
                            <Box sx={{ p: 2, bgcolor: DIFF_COLORS[dayPlan.difficulty || 'default'], color: 'white', position: 'relative' }}>
                                {dayPlan.completed && (
                                    <Box sx={{ position: 'absolute', top: 8, right: 8, bgcolor: 'rgba(255,255,255,0.3)', borderRadius: '50%', width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <CheckCircle size={18} color="white" />
                                    </Box>
                                )}
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pr: dayPlan.completed ? 4 : 0 }}>
                                    <Typography variant="h6" fontWeight="bold">Day {dayPlan.day}</Typography>
                                    {dayPlan.difficultyLabel && (
                                        <Chip label={dayPlan.difficultyLabel} size="small"
                                            sx={{ bgcolor: 'rgba(255,255,255,0.25)', color: 'white', fontWeight: 600, fontSize: '0.7rem', height: 20 }} />
                                    )}
                                </Box>
                                <Typography variant="caption" sx={{ opacity: 0.9 }}>{dayPlan.focus}</Typography>
                            </Box>

                            <CardContent sx={{ flexGrow: 1 }}>
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                    {dayPlan.description}
                                </Typography>

                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    {Array.isArray(dayPlan.exercises) ? (
                                        dayPlan.exercises.map((ex, i) => (
                                            <Box key={i} sx={{ p: 1.5, bgcolor: 'background.default', borderRadius: 1, display: 'flex', gap: 2, alignItems: 'center' }}>
                                                <CardMedia
                                                    component="img"
                                                    sx={{ width: 56, height: 56, borderRadius: 1, objectFit: 'cover', flexShrink: 0 }}
                                                    image={ex.image || "/exercises/cardio.gif"}
                                                    alt={ex.name}
                                                />
                                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                                    <Typography variant="subtitle2" fontWeight="bold" noWrap>{ex.name}</Typography>
                                                    {ex.sets && (
                                                        <Chip
                                                            label={`${ex.sets} sets × ${ex.reps} reps`}
                                                            size="small"
                                                            sx={{ mt: 0.5, height: 20, fontSize: '0.68rem', bgcolor: DIFF_COLORS[ex.difficulty?.toLowerCase() || 'default'] + '20', color: DIFF_COLORS[ex.difficulty?.toLowerCase() || 'default'] }}
                                                        />
                                                    )}
                                                    <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.25 }}>
                                                        🛠 {ex.equipment}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        ))
                                    ) : (
                                        <Box>
                                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                                {dayPlan.exercises}
                                            </Typography>
                                            <Typography variant="caption" color="error">
                                                * Regenerate plan to see detailed equipment list
                                            </Typography>
                                        </Box>
                                    )}
                                </Box>
                            </CardContent>
                            <CardActions sx={{ p: 2, pt: 0 }}>
                                <Button
                                    fullWidth
                                    variant="contained"
                                    startIcon={<Play size={18} />}
                                    onClick={() => navigate(`/workout/session?day=${dayPlan.day}`)}
                                >
                                    Start Day {dayPlan.day}
                                </Button>
                            </CardActions>
                        </Card>
                    </Grid>
                ))}
            </Grid>
        </Box>
    );
};

export default WorkoutPlan;
