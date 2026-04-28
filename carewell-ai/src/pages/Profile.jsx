import React, { useState, useEffect } from 'react';
import {
    Box,
    Grid,
    Paper,
    Typography,
    TextField,
    MenuItem,
    Button,
    Chip,
    FormControlLabel,
    Checkbox,
    Snackbar,
    Alert,
    CircularProgress,
} from '@mui/material';
import { Save, User, Activity, Scale, Ruler } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getProfile, updateProfile } from '../services/api';

const DEFAULT_PROFILE = {
    age: '',
    gender: 'male',
    height: '',
    weight: '',
    activityLevel: 'moderate',
    medicalConditions: {
        diabetes: false,
        hypertension: false,
        asthma: false,
        backPain: false,
    },
};

const Profile = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);
    const [snack, setSnack] = useState({ open: false, msg: '', severity: 'success' });
    const [bmi, setBmi] = useState(null);
    const [bmiCategory, setBmiCategory] = useState('');

    const [profile, setProfile] = useState(DEFAULT_PROFILE);

    // Load saved profile on mount
    useEffect(() => {
        if (!user?.id) { setFetching(false); return; }
        getProfile(user.id)
            .then(data => {
                if (data?.profile && Object.keys(data.profile).length > 0) {
                    const p = data.profile;
                    setProfile({
                        age: p.age ?? '',
                        gender: p.gender ?? 'male',
                        height: p.height ?? '',
                        weight: p.weight ?? '',
                        activityLevel: p.activityLevel ?? 'moderate',
                        medicalConditions: {
                            diabetes: p.medicalConditions?.diabetes ?? false,
                            hypertension: p.medicalConditions?.hypertension ?? false,
                            asthma: p.medicalConditions?.asthma ?? false,
                            backPain: p.medicalConditions?.backPain ?? false,
                        },
                    });
                }
            })
            .catch(() => {})
            .finally(() => setFetching(false));
    }, [user?.id]);

    useEffect(() => {
        calculateBMI();
    }, [profile.height, profile.weight]);

    const calculateBMI = () => {
        const h = parseFloat(profile.height);
        const w = parseFloat(profile.weight);
        if (h > 0 && w > 0) {
            const heightInMeters = h / 100;
            const bmiValue = (w / (heightInMeters * heightInMeters)).toFixed(1);
            setBmi(bmiValue);
            if (bmiValue < 18.5) setBmiCategory('Underweight');
            else if (bmiValue < 25) setBmiCategory('Normal Weight');
            else if (bmiValue < 30) setBmiCategory('Overweight');
            else setBmiCategory('Obese');
        } else {
            setBmi(null);
            setBmiCategory('');
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setProfile((prev) => ({ ...prev, [name]: value }));
    };

    const handleCheckboxChange = (e) => {
        const { name, checked } = e.target;
        setProfile((prev) => ({
            ...prev,
            medicalConditions: { ...prev.medicalConditions, [name]: checked },
        }));
    };

    const handleSave = async () => {
        if (!user?.id) { setSnack({ open: true, msg: 'Please log in first', severity: 'error' }); return; }
        setLoading(true);
        try {
            await updateProfile(user.id, profile);
            setSnack({ open: true, msg: 'Profile saved successfully!', severity: 'success' });
        } catch {
            setSnack({ open: true, msg: 'Failed to save profile. Please try again.', severity: 'error' });
        } finally {
            setLoading(false);
        }
    };

    const getBmiColor = () => {
        if (bmiCategory === 'Normal Weight') return '#4CAF50';
        if (bmiCategory === 'Overweight') return '#FF9800';
        return '#f44336';
    };

    if (fetching) return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 300 }}>
            <CircularProgress sx={{ color: '#2A9D8F' }} />
        </Box>
    );

    return (
        <Box maxWidth="lg" sx={{ mx: 'auto' }}>
            <Box sx={{ mb: 4 }}>
                <Typography variant="h4" fontWeight="bold" gutterBottom>My Profile</Typography>
                <Typography variant="body1" color="text.secondary">Manage your personal information and health metrics</Typography>
            </Box>

            <Grid container spacing={3}>
                {/* Left Column */}
                <Grid item xs={12} md={8}>
                    <Paper sx={{ p: 3, mb: 3 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                            <User size={24} color="#2A9D8F" />
                            <Typography variant="h6" fontWeight="600">Personal Details</Typography>
                        </Box>
                        <Grid container spacing={3}>
                            <Grid item xs={12} sm={6}>
                                <TextField fullWidth label="Age" name="age" type="number"
                                    value={profile.age} onChange={handleChange} />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField fullWidth select label="Gender" name="gender"
                                    value={profile.gender} onChange={handleChange}>
                                    <MenuItem value="male">Male</MenuItem>
                                    <MenuItem value="female">Female</MenuItem>
                                    <MenuItem value="other">Other</MenuItem>
                                </TextField>
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField fullWidth label="Height (cm)" name="height" type="number"
                                    value={profile.height} onChange={handleChange}
                                    InputProps={{ startAdornment: <Ruler size={18} style={{ marginRight: 8, opacity: 0.5 }} /> }} />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <TextField fullWidth label="Weight (kg)" name="weight" type="number"
                                    value={profile.weight} onChange={handleChange}
                                    InputProps={{ startAdornment: <Scale size={18} style={{ marginRight: 8, opacity: 0.5 }} /> }} />
                            </Grid>
                            <Grid item xs={12}>
                                <TextField fullWidth select label="Activity Level" name="activityLevel"
                                    value={profile.activityLevel} onChange={handleChange}>
                                    <MenuItem value="sedentary">Sedentary (Little or no exercise)</MenuItem>
                                    <MenuItem value="light">Lightly active (1-3 days/week)</MenuItem>
                                    <MenuItem value="moderate">Moderately active (3-5 days/week)</MenuItem>
                                    <MenuItem value="active">Active (6-7 days/week)</MenuItem>
                                    <MenuItem value="very_active">Very active (Hard exercise & physical job)</MenuItem>
                                </TextField>
                            </Grid>
                        </Grid>
                    </Paper>

                    <Paper sx={{ p: 3 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                            <Activity size={24} color="#2A9D8F" />
                            <Typography variant="h6" fontWeight="600">Medical Conditions</Typography>
                        </Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            Select any conditions that apply. This helps us tailor your workout plan safely.
                        </Typography>
                        <Grid container>
                            {[['diabetes','Diabetes'],['hypertension','Hypertension (High BP)'],['asthma','Asthma'],['backPain','Chronic Back Pain']].map(([key, label]) => (
                                <Grid item xs={12} sm={6} key={key}>
                                    <FormControlLabel
                                        control={<Checkbox checked={profile.medicalConditions[key]} onChange={handleCheckboxChange} name={key} />}
                                        label={label} />
                                </Grid>
                            ))}
                        </Grid>
                    </Paper>
                </Grid>

                {/* Right Column */}
                <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 3, mb: 3, background: 'linear-gradient(135deg, #2A9D8F 0%, #219EBC 100%)', color: 'white' }}>
                        <Typography variant="h6" fontWeight="600" gutterBottom>BMI Calculator</Typography>
                        {bmi ? (
                            <>
                                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1 }}>
                                    <Typography variant="h2" fontWeight="700">{bmi}</Typography>
                                    <Typography variant="subtitle1">kg/m²</Typography>
                                </Box>
                                <Chip label={bmiCategory}
                                    sx={{ bgcolor: 'rgba(255,255,255,0.25)', color: 'white', fontWeight: 700, mb: 2, border: `2px solid ${getBmiColor()}` }} />
                                <Typography variant="body2" sx={{ opacity: 0.9 }}>
                                    Based on your height and weight, your BMI suggests you are {bmiCategory.toLowerCase()}.
                                </Typography>
                            </>
                        ) : (
                            <Typography variant="body2" sx={{ opacity: 0.8, mt: 1 }}>
                                Enter your height and weight above to calculate your BMI.
                            </Typography>
                        )}
                    </Paper>

                    <Button fullWidth variant="contained" size="large" startIcon={<Save />}
                        onClick={handleSave} disabled={loading} sx={{ height: 56, bgcolor: '#2A9D8F', '&:hover': { bgcolor: '#21867a' } }}>
                        {loading ? 'Saving...' : 'Save Changes'}
                    </Button>
                </Grid>
            </Grid>

            <Snackbar open={snack.open} autoHideDuration={3000} onClose={() => setSnack(s => ({ ...s, open: false }))}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
                <Alert severity={snack.severity} onClose={() => setSnack(s => ({ ...s, open: false }))} sx={{ width: '100%' }}>
                    {snack.msg}
                </Alert>
            </Snackbar>
        </Box>
    );
};

export default Profile;
