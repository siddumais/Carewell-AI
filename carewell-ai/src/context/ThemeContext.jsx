import React, { createContext, useState, useMemo, useContext } from 'react';
import { createTheme, ThemeProvider as MUIThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

const ThemeContext = createContext();

export const useThemeContext = () => useContext(ThemeContext);

export const ThemeProvider = ({ children }) => {
    const [mode, setMode] = useState('light');

    const colorMode = useMemo(
        () => ({
            toggleColorMode: () => {
                setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
            },
        }),
        [],
    );

    const theme = useMemo(
        () =>
            createTheme({
                palette: {
                    mode,
                    primary: {
                        main: '#2A9D8F', // Teal
                        contrastText: '#ffffff',
                    },
                    secondary: {
                        main: '#264653', // Dark Blue
                    },
                    background: {
                        default: mode === 'light' ? '#F4F6F8' : '#121212',
                        paper: mode === 'light' ? '#ffffff' : '#1E1E1E',
                    },
                    text: {
                        primary: mode === 'light' ? '#264653' : '#E0E0E0',
                        secondary: mode === 'light' ? '#5F6F7E' : '#A0A0A0',
                    },
                },
                typography: {
                    fontFamily: "'Inter', sans-serif",
                    h1: {
                        fontFamily: "'Outfit', sans-serif",
                        fontWeight: 700,
                    },
                    h2: {
                        fontFamily: "'Outfit', sans-serif",
                        fontWeight: 600,
                    },
                    h3: {
                        fontFamily: "'Outfit', sans-serif",
                        fontWeight: 600,
                    },
                    h4: {
                        fontFamily: "'Outfit', sans-serif",
                        fontWeight: 500,
                    },
                    h5: {
                        fontFamily: "'Outfit', sans-serif",
                        fontWeight: 500,
                    },
                    h6: {
                        fontFamily: "'Outfit', sans-serif",
                        fontWeight: 500,
                    },
                    button: {
                        textTransform: 'none',
                        fontWeight: 600,
                    },
                },
                shape: {
                    borderRadius: 12,
                },
                components: {
                    MuiButton: {
                        styleOverrides: {
                            root: {
                                borderRadius: '8px',
                                padding: '10px 24px',
                                boxShadow: 'none',
                                '&:hover': {
                                    boxShadow: '0px 4px 12px rgba(42, 157, 143, 0.2)',
                                },
                            },
                            containedPrimary: {
                                background: 'linear-gradient(45deg, #2A9D8F 30%, #219EBC 90%)',
                            },
                        },
                    },
                    MuiPaper: {
                        styleOverrides: {
                            root: {
                                backgroundImage: 'none',
                            },
                            elevation1: {
                                boxShadow: '0px 4px 20px rgba(0, 0, 0, 0.05)',
                            },
                        },
                    },
                },
            }),
        [mode],
    );

    return (
        <ThemeContext.Provider value={colorMode}>
            <MUIThemeProvider theme={theme}>
                <CssBaseline />
                {children}
            </MUIThemeProvider>
        </ThemeContext.Provider>
    );
};
