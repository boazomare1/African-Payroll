import React from 'react';
import { Container, Typography, Paper, Box } from '@mui/material';

const Settings: React.FC = () => {
  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 600, mb: 4 }}>
        System Settings
      </Typography>
      
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Configuration & Preferences
        </Typography>
        <Typography color="textSecondary">
          This page will contain system configuration options including:
        </Typography>
        <Box component="ul" sx={{ mt: 2, pl: 3 }}>
          <li>Company information and branding</li>
          <li>Tax rates and compliance settings</li>
          <li>User permissions and roles</li>
          <li>Integration configurations</li>
          <li>System preferences and notifications</li>
        </Box>
      </Paper>
    </Container>
  );
};

export default Settings;

