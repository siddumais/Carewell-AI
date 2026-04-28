import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
    Box,
    Button,
    TextField,
    Typography,
    InputAdornment,
    IconButton,
    Alert,
    MenuItem,
    Grid,
} from '@mui/material';
import { Eye, EyeOff, Mail, Lock, User, Activity } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFormik } from 'formik';
import * as Yup from 'yup';

const Signup = () => {
    const navigate = useNavigate();
    const { signup, verifyOTP, resendOTP } = useAuth();
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showOTPInput, setShowOTPInput] = useState(false);
    const [userEmail, setUserEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [otpError, setOtpError] = useState('');
    const [resendLoading, setResendLoading] = useState(false);

    const validationSchema = Yup.object({
        firstName: Yup.string()
            .required('First Name is required')
            .min(2, 'First name must be at least 2 characters'),
        lastName: Yup.string()
            .required('Last Name is required')
            .min(2, 'Last name must be at least 2 characters'),
        email: Yup.string()
            .email('Please enter a valid email address')
            .required('Email is required')
            .matches(
                /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
                'Please enter a valid email format'
            )
            .lowercase('Email must be in lowercase'),
        password: Yup.string()
            .min(6, 'Password must be at least 6 characters')
            .required('Password is required')
            .matches(
                /^(?=.*[a-zA-Z])(?=.*[0-9])/,
                'Password must contain at least one letter and one number'
            ),
        fitnessGoal: Yup.string().required('Fitness Goal is required'),
    });

    const formik = useFormik({
        initialValues: {
            firstName: '',
            lastName: '',
            email: '',
            password: '',
            fitnessGoal: 'General Health',
        },
        validationSchema: validationSchema,
        onSubmit: async (values) => {
            setLoading(true);
            setError('');
            try {
                const userData = {
                    name: `${values.firstName} ${values.lastName}`,
                    email: values.email,
                    password: values.password,
                    fitnessGoal: values.fitnessGoal,
                };
                const result = await signup(userData);
                
                if (result.requiresOTP) {
                    setShowOTPInput(true);
                    setUserEmail(values.email);
                    setError('');
                } else {
                    navigate('/');
                }
            } catch (err) {
                setError(err.message || 'Failed to create account.');
            } finally {
                setLoading(false);
            }
        },
    });

    const handleVerifyOTP = async () => {
        if (!otp || otp.length !== 6) {
            setOtpError('Please enter a valid 6-digit OTP');
            return;
        }
        
        setLoading(true);
        setOtpError('');
        try {
            await verifyOTP(userEmail, otp);
            navigate('/');
        } catch (err) {
            setOtpError(err.message || 'Invalid OTP. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleResendOTP = async () => {
        setResendLoading(true);
        setOtpError('');
        try {
            await resendOTP(userEmail);
            setError('New OTP sent to your email!');
            setTimeout(() => setError(''), 3000);
        } catch (err) {
            setOtpError(err.message || 'Failed to resend OTP');
        } finally {
            setResendLoading(false);
        }
    };

    return (
        <Box component="form" onSubmit={formik.handleSubmit} sx={{ width: '100%' }}>
            <Typography variant="h5" fontWeight="bold" align="center" gutterBottom>
                {showOTPInput ? 'Verify Your Email' : 'Create Account'}
            </Typography>
            <Typography
                variant="body2"
                color="text.secondary"
                align="center"
                sx={{ mb: 4 }}
            >
                {showOTPInput 
                    ? `Enter the 6-digit code sent to ${userEmail}`
                    : 'Start your fitness journey with CareWell AI'
                }
            </Typography>

            {error && (
                <Alert severity={error.includes('sent') ? 'success' : 'error'} sx={{ mb: 3 }}>
                    {error}
                </Alert>
            )}

            {!showOTPInput ? (
                <>
                    <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                    <TextField
                        fullWidth
                        label="First Name"
                        name="firstName"
                        value={formik.values.firstName}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        error={formik.touched.firstName && Boolean(formik.errors.firstName)}
                        helperText={formik.touched.firstName && formik.errors.firstName}
                        margin="normal"
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <User size={20} />
                                </InputAdornment>
                            ),
                        }}
                    />
                </Grid>
                <Grid item xs={12} sm={6}>
                    <TextField
                        fullWidth
                        label="Last Name"
                        name="lastName"
                        value={formik.values.lastName}
                        onChange={formik.handleChange}
                        onBlur={formik.handleBlur}
                        error={formik.touched.lastName && Boolean(formik.errors.lastName)}
                        helperText={formik.touched.lastName && formik.errors.lastName}
                        margin="normal"
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <User size={20} />
                                </InputAdornment>
                            ),
                        }}
                    />
                </Grid>
            </Grid>

            <TextField
                fullWidth
                label="Email Address"
                name="email"
                type="email"
                value={formik.values.email}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.email && Boolean(formik.errors.email)}
                helperText={formik.touched.email && formik.errors.email}
                margin="normal"
                InputProps={{
                    startAdornment: (
                        <InputAdornment position="start">
                            <Mail size={20} />
                        </InputAdornment>
                    ),
                }}
            />

            <TextField
                fullWidth
                select
                label="Primary Fitness Goal"
                name="fitnessGoal"
                value={formik.values.fitnessGoal}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.fitnessGoal && Boolean(formik.errors.fitnessGoal)}
                helperText={formik.touched.fitnessGoal && formik.errors.fitnessGoal}
                margin="normal"
                InputProps={{
                    startAdornment: (
                        <InputAdornment position="start">
                            <Activity size={20} />
                        </InputAdornment>
                    ),
                }}
            >
                <MenuItem value="General Health">General Health</MenuItem>
                <MenuItem value="Weight Loss">Weight Loss</MenuItem>
                <MenuItem value="Muscle Gain">Muscle Gain</MenuItem>
                <MenuItem value="Flexibility">Flexibility</MenuItem>
                <MenuItem value="Stress Relief">Stress Relief</MenuItem>
            </TextField>

            <TextField
                fullWidth
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={formik.values.password}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                error={formik.touched.password && Boolean(formik.errors.password)}
                helperText={formik.touched.password && formik.errors.password}
                margin="normal"
                InputProps={{
                    startAdornment: (
                        <InputAdornment position="start">
                            <Lock size={20} />
                        </InputAdornment>
                    ),
                    endAdornment: (
                        <InputAdornment position="end">
                            <IconButton
                                onClick={() => setShowPassword(!showPassword)}
                                edge="end"
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </IconButton>
                        </InputAdornment>
                    ),
                }}
            />

            <Button
                fullWidth
                size="large"
                type="submit"
                variant="contained"
                disabled={loading}
                sx={{ mt: 4, mb: 2, height: 48 }}
            >
                {loading ? 'Creating Account...' : 'Sign Up'}
            </Button>

            <Box sx={{ textAlign: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                    Already have an account?{' '}
                    <Link
                        to="/login"
                        style={{
                            color: '#2A9D8F',
                            textDecoration: 'none',
                            fontWeight: 600,
                        }}
                    >
                        Sign in
                    </Link>
                </Typography>
            </Box>
            </>
            ) : (
                <>
                    {/* OTP Verification Section */}
                    {otpError && (
                        <Alert severity="error" sx={{ mb: 3 }}>
                            {otpError}
                        </Alert>
                    )}
                    
                    <TextField
                        fullWidth
                        label="Enter 6-Digit OTP"
                        value={otp}
                        onChange={(e) => {
                            const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                            setOtp(value);
                            setOtpError('');
                        }}
                        margin="normal"
                        inputProps={{
                            maxLength: 6,
                            style: { 
                                fontSize: '24px', 
                                textAlign: 'center', 
                                letterSpacing: '12px',
                                fontWeight: 'bold'
                            }
                        }}
                        placeholder="000000"
                        helperText="Check your email for the verification code"
                    />

                    <Button
                        fullWidth
                        size="large"
                        variant="contained"
                        onClick={handleVerifyOTP}
                        disabled={loading || otp.length !== 6}
                        sx={{ mt: 3, mb: 2, height: 48 }}
                    >
                        {loading ? 'Verifying...' : 'Verify Email'}
                    </Button>

                    <Box sx={{ textAlign: 'center', mb: 2 }}>
                        <Typography variant="body2" color="text.secondary">
                            Didn't receive the code?{' '}
                            <Button
                                onClick={handleResendOTP}
                                disabled={resendLoading}
                                sx={{
                                    color: '#2A9D8F',
                                    textTransform: 'none',
                                    fontWeight: 600,
                                    p: 0,
                                    minWidth: 'auto',
                                    '&:hover': {
                                        backgroundColor: 'transparent',
                                        textDecoration: 'underline',
                                    },
                                }}
                            >
                                {resendLoading ? 'Sending...' : 'Resend OTP'}
                            </Button>
                        </Typography>
                    </Box>

                    <Box sx={{ textAlign: 'center' }}>
                        <Button
                            onClick={() => {
                                setShowOTPInput(false);
                                setOtp('');
                                setOtpError('');
                            }}
                            sx={{
                                color: 'text.secondary',
                                textTransform: 'none',
                            }}
                        >
                            ← Back to Signup
                        </Button>
                    </Box>
                </>
            )}
        </Box>
    );
};

export default Signup;
