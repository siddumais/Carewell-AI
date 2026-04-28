import React from 'react';
import { Outlet } from 'react-router-dom';
import { Box, Container, Paper, Typography } from '@mui/material';
import { HeartPulse } from 'lucide-react';

const AuthLayout = () => {
    return (
        <Box
            sx={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: 'background.default',
                p: 2,
            }}
        >
            <Container maxWidth="sm">
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        mb: 4,
                    }}
                >
                    <Box
                        sx={{
                            width: 56,
                            height: 56,
                            borderRadius: '16px',
                            bgcolor: 'primary.main',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            mb: 2,
                        }}
                    >
                        <HeartPulse size={32} />
                    </Box>
                    <Typography variant="h4" fontWeight="bold" color="text.primary">
                        CareWell AI
                    </Typography>
                    <Typography variant="body1" color="text.secondary">
                        Your Smart Virtual Fitness Trainer
                    </Typography>
                </Box>
                <Paper
                    elevation={0}
                    sx={{
                        p: 4,
                        borderRadius: 4,
                        border: '1px solid',
                        borderColor: 'divider',
                    }}
                >
                    <Outlet />
                </Paper>
            </Container>
        </Box>
    );
};

export default AuthLayout;
