import React from 'react';
import { Container, Typography, Paper, Box } from '@mui/material';

const Reports: React.FC = () => {
  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 600, mb: 4 }}>
        Reports & Analytics
      </Typography>
      
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Business Intelligence
        </Typography>
        <Typography color="textSecondary">
          This page will contain comprehensive reporting and analytics including:
        </Typography>
        <Box component="ul" sx={{ mt: 2, pl: 3 }}>
          <li>Payroll cost analysis</li>
          <li>Tax compliance reports</li>
          <li>Employee performance metrics</li>
          <li>Department cost allocation</li>
          <li>Custom report builder</li>
        </Box>
      </Paper>
    </Container>
  );
};

export default Reports;

