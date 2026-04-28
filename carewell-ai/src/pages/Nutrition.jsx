import React, { useState, useEffect } from 'react';
import {
    Box, Typography, Grid, Paper, Card, CardContent, Chip, LinearProgress,
    Button, CircularProgress, TextField, MenuItem, Tabs, Tab, Snackbar, Alert,
    ToggleButton, ToggleButtonGroup, Divider, IconButton, Tooltip,
} from '@mui/material';
import { Utensils, Flame, Apple, RefreshCw, Search, ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getNutritionPlan, getNutritionFoods } from '../services/api';

const MEAL_COLORS = { Breakfast: '#E9C46A', Lunch: '#2A9D8F', Snack: '#E76F51', Dinner: '#264653' };
const MEAL_ICONS  = { Breakfast: '🌅', Lunch: '☀️', Snack: '🍎', Dinner: '🌙' };

const GOAL_TIPS = {
    'weight loss':    'Focus on high-protein desi foods like daal, chicken tikka, and raita to stay full while in a calorie deficit.',
    'weight gain':    'Include ghee, lassi, whole grain parathas, and calorie-dense dals to hit your surplus.',
    'muscle gain':    'Prioritize protein-rich meals — eggs, paneer, chicken, daal — spread across all 4 meals.',
    'general health': 'Eat a variety of colorful vegetables, dals, and whole grains for balanced nutrition.',
    'stress relief':  'Warm milk, oats, bananas, and daal are proven stress-busting comfort foods.',
};

const DAY_PRESETS = [
    { label: '1 Day',    value: 1 },
    { label: '3 Days',   value: 3 },
    { label: '7 Days',   value: 7 },
    { label: '30 Days',  value: 30 },
    { label: 'Custom',   value: 'custom' },
];

const MacroBar = ({ label, value, total, color }) => (
    <Box sx={{ mb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography variant="body2" fontWeight="500">{label}</Typography>
            <Typography variant="caption" color="text.secondary">{value}g / {total}g</Typography>
        </Box>
        <LinearProgress variant="determinate" value={Math.min((value / total) * 100, 100)}
            sx={{ height: 8, borderRadius: 4, bgcolor: `${color}20`,
                  '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 4 } }} />
    </Box>
);

const Nutrition = () => {
    const { user } = useAuth();
    const [plan, setPlan]             = useState(null);
    const [loading, setLoading]       = useState(false);
    const [tab, setTab]               = useState(0);
    const [dietType, setDietType]     = useState('any');
    const [days, setDays]             = useState(7);
    const [customDays, setCustomDays] = useState('');
    const [isCustom, setIsCustom]     = useState(false);
    const [activeDayIdx, setActiveDayIdx] = useState(0);
    const [foods, setFoods]           = useState([]);
    const [foodSearch, setFoodSearch] = useState('');
    const [foodCategory, setFoodCategory] = useState('');
    const [categories, setCategories] = useState([]);
    const [snackbar, setSnackbar]     = useState({ open: false, message: '', severity: 'success' });

    const effectiveDays = isCustom ? (parseInt(customDays) || 1) : days;

    const fetchPlan = async (regenerate = false) => {
        if (!user?.id) return;
        setLoading(true);
        setActiveDayIdx(0);
        try {
            const profile = user.profile || {};
            const data = await getNutritionPlan({
                userId: user.id,
                regenerate,
                days: effectiveDays,
                weight: profile.weight || 70,
                height: profile.height || 170,
                age: profile.age || 25,
                gender: profile.gender || 'male',
                activityLevel: profile.activityLevel || 'moderate',
                fitnessGoal: user.fitnessGoal || 'General Health',
                dietType,
                conditions: Object.entries(profile.medicalConditions || {})
                    .filter(([_, v]) => v).map(([k]) => k),
            });
            setPlan(data);
            setSnackbar({ open: true, message: `${data.days}-day plan generated!`, severity: 'success' });
        } catch (e) {
            setSnackbar({ open: true, message: 'Failed to load nutrition plan', severity: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const fetchFoods = async () => {
        try {
            const params = {};
            if (foodSearch) params.search = foodSearch;
            if (foodCategory) params.category = foodCategory;
            if (dietType !== 'any') params.dietType = dietType;
            const data = await getNutritionFoods(params);
            setFoods(data.foods || []);
            if (data.categories) setCategories(data.categories);
        } catch (e) { console.error('Failed to load foods', e); }
    };

    useEffect(() => { fetchPlan(); }, [user?.id]);
    useEffect(() => { if (tab === 1) fetchFoods(); }, [tab, foodSearch, foodCategory, dietType]);

    const activeDay = plan?.day_plans?.[activeDayIdx];
    const macroTargets = plan ? {
        protein: Math.round(plan.daily_target * 0.3 / 4),
        carbs:   Math.round(plan.daily_target * 0.45 / 4),
        fat:     Math.round(plan.daily_target * 0.25 / 9),
    } : { protein: 150, carbs: 250, fat: 70 };

    const goalKey = Object.keys(GOAL_TIPS).find(k =>
        (plan?.goal || user?.fitnessGoal || '').toLowerCase().includes(k)
    ) || 'general health';

    const handleDayPreset = (val) => {
        if (val === 'custom') { setIsCustom(true); }
        else { setIsCustom(false); setDays(val); }
    };

    return (
        <Box maxWidth="xl">
            {/* ── Header ── */}
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
                <Box>
                    <Typography variant="h4" fontWeight="bold" gutterBottom>🍛 Nutrition Plan</Typography>
                    <Typography variant="body1" color="text.secondary">
                        Personalized Pakistani & Indian meals —{' '}
                        {plan ? `${plan.daily_target} kcal daily · ${plan.goal}` : 'Loading...'}
                    </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                    <TextField select size="small" value={dietType} onChange={(e) => setDietType(e.target.value)} sx={{ minWidth: 120 }}>
                        <MenuItem value="any">All Foods</MenuItem>
                        <MenuItem value="veg">🥬 Veg Only</MenuItem>
                        <MenuItem value="non-veg">🍗 Non-Veg</MenuItem>
                    </TextField>
                    <Button variant="contained" startIcon={<RefreshCw size={16} />}
                        onClick={() => fetchPlan(true)} disabled={loading}>
                        {loading ? 'Generating...' : 'Generate Plan'}
                    </Button>
                </Box>
            </Box>

            {/* ── Day Selector ── */}
            <Paper sx={{ p: 2, mb: 3, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Calendar size={18} />
                    <Typography variant="subtitle2" fontWeight="600">Plan Duration:</Typography>
                </Box>
                <ToggleButtonGroup exclusive size="small"
                    value={isCustom ? 'custom' : days}
                    onChange={(_, val) => { if (val !== null) handleDayPreset(val); }}>
                    {DAY_PRESETS.map(p => (
                        <ToggleButton key={p.value} value={p.value} sx={{ px: 2, fontWeight: 600 }}>
                            {p.label}
                        </ToggleButton>
                    ))}
                </ToggleButtonGroup>
                {isCustom && (
                    <TextField size="small" type="number" placeholder="Days (1-30)"
                        value={customDays} onChange={(e) => setCustomDays(e.target.value)}
                        inputProps={{ min: 1, max: 30 }} sx={{ width: 130 }} />
                )}
                <Chip label={`${effectiveDays} day${effectiveDays > 1 ? 's' : ''} selected`}
                    color="primary" size="small" variant="outlined" />
            </Paper>

            <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
                <Tab label="Meal Plan" />
                <Tab label="Browse Foods" />
            </Tabs>

            {tab === 0 && (
                loading ? (
                    <Box sx={{ textAlign: 'center', py: 8 }}>
                        <CircularProgress size={48} />
                        <Typography sx={{ mt: 2 }}>Generating your {effectiveDays}-day plan...</Typography>
                    </Box>
                ) : plan?.day_plans ? (
                    <>
                        {/* ── Day Navigator (multi-day only) ── */}
                        {plan.days > 1 && (
                            <Paper sx={{ p: 2, mb: 3 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Tooltip title="Previous day"><span>
                                        <IconButton size="small" onClick={() => setActiveDayIdx(i => i - 1)} disabled={activeDayIdx === 0}>
                                            <ChevronLeft size={20} />
                                        </IconButton>
                                    </span></Tooltip>
                                    <Box sx={{ display: 'flex', gap: 0.8, overflowX: 'auto', flex: 1, pb: 0.5 }}>
                                        {plan.day_plans.map((dp, idx) => (
                                            <Chip key={idx}
                                                label={plan.days <= 7 ? dp.label : `Day ${dp.day}`}
                                                onClick={() => setActiveDayIdx(idx)}
                                                color={idx === activeDayIdx ? 'primary' : 'default'}
                                                variant={idx === activeDayIdx ? 'filled' : 'outlined'}
                                                size="small"
                                                sx={{ cursor: 'pointer', fontWeight: idx === activeDayIdx ? 700 : 400, whiteSpace: 'nowrap' }} />
                                        ))}
                                    </Box>
                                    <Tooltip title="Next day"><span>
                                        <IconButton size="small" onClick={() => setActiveDayIdx(i => i + 1)} disabled={activeDayIdx === plan.days - 1}>
                                            <ChevronRight size={20} />
                                        </IconButton>
                                    </span></Tooltip>
                                </Box>
                            </Paper>
                        )}

                        {activeDay && (
                            <>
                                <Box sx={{ mb: 2 }}>
                                    <Typography variant="h6" fontWeight="700">
                                        {plan.days === 1 ? "Today's Meals" : `📅 ${activeDay.label}`}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                        Day {activeDay.day} of {plan.days} · {activeDay.totals.calories} kcal
                                    </Typography>
                                </Box>

                                <Grid container spacing={3}>
                                    <Grid item xs={12} md={8}>
                                        <Grid container spacing={2}>
                                            {activeDay.meals.map((meal) => (
                                                <Grid item xs={12} sm={6} key={meal.meal_type}>
                                                    <Card sx={{ height: '100%', transition: '0.2s', '&:hover': { transform: 'translateY(-4px)', boxShadow: 4 } }}>
                                                        <Box sx={{ height: 8, bgcolor: MEAL_COLORS[meal.meal_type] || '#2A9D8F' }} />
                                                        <CardContent>
                                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                                                                <Typography variant="h5">{MEAL_ICONS[meal.meal_type] || '🍽️'}</Typography>
                                                                <Chip label={meal.meal_type} size="small"
                                                                    sx={{ bgcolor: (MEAL_COLORS[meal.meal_type] || '#2A9D8F') + '20',
                                                                          color: MEAL_COLORS[meal.meal_type] || '#2A9D8F', fontWeight: 700 }} />
                                                                <Chip label={meal.diet_type === 'veg' ? '🥬 Veg' : '🍗'}
                                                                    size="small" variant="outlined" />
                                                            </Box>
                                                            <Typography variant="h6" fontWeight="700" gutterBottom>{meal.food_name}</Typography>
                                                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                                                                {meal.category} · {meal.region} · {meal.serving_size}
                                                            </Typography>
                                                            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5 }}>
                                                                <Chip icon={<Flame size={14} />} label={`${meal.calories} kcal`}
                                                                    size="small" color="error" variant="outlined" />
                                                                <Chip label={`P: ${meal.protein_g}g`} size="small" sx={{ bgcolor: '#2A9D8F20', color: '#2A9D8F' }} />
                                                                <Chip label={`C: ${meal.carbs_g}g`}  size="small" sx={{ bgcolor: '#E9C46A20', color: '#B8860B' }} />
                                                                <Chip label={`F: ${meal.fat_g}g`}    size="small" sx={{ bgcolor: '#E76F5120', color: '#E76F51' }} />
                                                            </Box>
                                                        </CardContent>
                                                    </Card>
                                                </Grid>
                                            ))}
                                        </Grid>
                                    </Grid>

                                    <Grid item xs={12} md={4}>
                                        <Paper sx={{ p: 3, mb: 3 }}>
                                            <Typography variant="h6" fontWeight="600" gutterBottom>Daily Summary</Typography>
                                            <Box sx={{ textAlign: 'center', my: 2 }}>
                                                <Typography variant="h3" fontWeight="700" color="primary">
                                                    {activeDay.totals.calories}
                                                </Typography>
                                                <Typography variant="body2" color="text.secondary">
                                                    of {plan.daily_target} kcal target
                                                </Typography>
                                                <LinearProgress variant="determinate"
                                                    value={Math.min((activeDay.totals.calories / plan.daily_target) * 100, 100)}
                                                    sx={{ height: 10, borderRadius: 5, mt: 1, bgcolor: '#e0e0e0',
                                                          '& .MuiLinearProgress-bar': { borderRadius: 5 } }} />
                                            </Box>
                                            <MacroBar label="Protein" value={activeDay.totals.protein_g} total={macroTargets.protein} color="#2A9D8F" />
                                            <MacroBar label="Carbs"   value={activeDay.totals.carbs_g}   total={macroTargets.carbs}   color="#E9C46A" />
                                            <MacroBar label="Fats"    value={activeDay.totals.fat_g}     total={macroTargets.fat}     color="#E76F51" />
                                        </Paper>

                                        {plan.days > 1 && (
                                            <Paper sx={{ p: 3, mb: 3, bgcolor: '#f8f9fa' }}>
                                                <Typography variant="subtitle2" fontWeight="600" gutterBottom>
                                                    📊 {plan.days}-Day Averages
                                                </Typography>
                                                {(() => {
                                                    const avg = (key) => Math.round(
                                                        plan.day_plans.reduce((s, d) => s + d.totals[key], 0) / plan.days
                                                    );
                                                    return (
                                                        <>
                                                            {[['Avg Calories', avg('calories') + ' kcal'], ['Avg Protein', avg('protein_g') + 'g'],
                                                              ['Avg Carbs', avg('carbs_g') + 'g'], ['Avg Fats', avg('fat_g') + 'g']].map(([label, val]) => (
                                                                <Box key={label}>
                                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
                                                                        <Typography variant="body2">{label}</Typography>
                                                                        <Typography variant="body2" fontWeight="700">{val}</Typography>
                                                                    </Box>
                                                                    <Divider />
                                                                </Box>
                                                            ))}
                                                        </>
                                                    );
                                                })()}
                                            </Paper>
                                        )}

                                        <Paper sx={{ p: 3, bgcolor: 'primary.main', color: 'white' }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                                                <Apple size={24} />
                                                <Typography variant="h6" fontWeight="600">Nutrition Tip</Typography>
                                            </Box>
                                            <Typography variant="body2" sx={{ opacity: 0.9, fontStyle: 'italic' }}>
                                                "{plan.tip || GOAL_TIPS[goalKey]}"
                                            </Typography>
                                        </Paper>
                                    </Grid>
                                </Grid>
                            </>
                        )}
                    </>
                ) : (
                    <Paper sx={{ p: 6, textAlign: 'center' }}>
                        <Utensils size={48} style={{ opacity: 0.3, marginBottom: 16 }} />
                        <Typography variant="h6" color="text.secondary">No nutrition plan yet</Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            Select your plan duration above, then click "Generate Plan"
                        </Typography>
                        <Button variant="contained" onClick={() => fetchPlan(true)}>Generate Plan</Button>
                    </Paper>
                )
            )}

            {tab === 1 && (
                <Box>
                    <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
                        <TextField size="small" placeholder="Search foods..." value={foodSearch}
                            onChange={(e) => setFoodSearch(e.target.value)}
                            InputProps={{ startAdornment: <Search size={16} style={{ marginRight: 8, opacity: 0.5 }} /> }}
                            sx={{ minWidth: 200 }} />
                        <TextField select size="small" value={foodCategory}
                            onChange={(e) => setFoodCategory(e.target.value)} sx={{ minWidth: 150 }}>
                            <MenuItem value="">All Categories</MenuItem>
                            {categories.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                        </TextField>
                    </Box>
                    <Grid container spacing={2}>
                        {foods.map((food, idx) => (
                            <Grid item xs={12} sm={6} md={4} key={idx}>
                                <Card sx={{ height: '100%' }}>
                                    <CardContent>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                                            <Chip label={food.category} size="small" />
                                            <Chip label={food.diet_type === 'veg' ? '🥬 Veg' : '🍗'} size="small" variant="outlined" />
                                        </Box>
                                        <Typography variant="subtitle1" fontWeight="700">{food.food_name}</Typography>
                                        <Typography variant="caption" color="text.secondary">{food.region} · {food.serving_size}</Typography>
                                        <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
                                            <Chip label={`${food.calories_per_serving} kcal`} size="small" color="error" variant="outlined" />
                                            <Chip label={`P:${food.protein_g}g`} size="small" />
                                            <Chip label={`C:${food.carbs_g}g`}  size="small" />
                                            <Chip label={`F:${food.fat_g}g`}    size="small" />
                                        </Box>
                                    </CardContent>
                                </Card>
                            </Grid>
                        ))}
                    </Grid>
                    {foods.length === 0 && (
                        <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                            No foods found. Try a different search or category.
                        </Typography>
                    )}
                </Box>
            )}

            <Snackbar open={snackbar.open} autoHideDuration={3000}
                onClose={() => setSnackbar({ ...snackbar, open: false })}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
                <Alert severity={snackbar.severity} variant="filled">{snackbar.message}</Alert>
            </Snackbar>
        </Box>
    );
};

export default Nutrition;
