import React from 'react';
import {
    AppBar,
    Toolbar,
    IconButton,
    Typography,
    Box,
    Avatar,
    useTheme,
} from '@mui/material';
import { Menu as MenuIcon, Sun, Moon, Bell } from 'lucide-react';
import { useThemeContext } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const Navbar = ({ onMenuClick }) => {
    const theme = useTheme();
    const { toggleColorMode } = useThemeContext();
    const { user } = useAuth();

    return (
        <AppBar
            position="sticky"
            sx={{
                bgcolor: 'background.default',
                boxShadow: 'none',
                borderBottom: `1px solid ${theme.palette.divider}`,
                zIndex: (theme) => theme.zIndex.drawer + 1,
            }}
        >
            <Toolbar sx={{ justifyContent: 'space-between' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <IconButton
                        color="inherit"
                        aria-label="open drawer"
                        edge="start"
                        onClick={onMenuClick}
                        sx={{ mr: 2, display: { md: 'none' }, color: 'text.primary' }}
                    >
                        <MenuIcon />
                    </IconButton>
                    <Typography
                        variant="h6"
                        noWrap
                        component="div"
                        sx={{
                            color: 'text.primary',
                            fontWeight: 600,
                            display: { xs: 'none', sm: 'block' },
                        }}
                    >
                        Welcome back, {user?.name?.split(' ')[0]}! 👋
                    </Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <IconButton onClick={toggleColorMode} sx={{ color: 'text.secondary' }}>
                        {theme.palette.mode === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                    </IconButton>
                    <IconButton sx={{ color: 'text.secondary' }}>
                        <Bell size={20} />
                    </IconButton>
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            ml: 1,
                            pl: 1,
                            borderLeft: `1px solid ${theme.palette.divider}`,
                        }}
                    >
                        <Avatar
                            alt={user?.name}
                            src={user?.avatar}
                            sx={{ width: 36, height: 36 }}
                        />
                        <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
                            <Typography variant="subtitle2" color="text.primary">
                                {user?.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {user?.fitnessGoal}
                            </Typography>
                        </Box>
                    </Box>
                </Box>
            </Toolbar>
        </AppBar>
    );
};

export default Navbar;
