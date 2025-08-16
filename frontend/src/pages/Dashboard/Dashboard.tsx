import React, { useState, useEffect } from 'react';

// Simple CSS styles
const styles = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '2rem'
  },
  title: {
    fontSize: '2rem',
    fontWeight: 'bold',
    marginBottom: '2rem',
    color: '#333'
  },
  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '1.5rem',
    marginBottom: '2rem'
  },
  metricCard: {
    backgroundColor: 'white',
    padding: '1.5rem',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    textAlign: 'center' as const
  },
  metricTitle: {
    fontSize: '0.9rem',
    color: '#666',
    marginBottom: '0.5rem'
  },
  metricValue: {
    fontSize: '2rem',
    fontWeight: 'bold',
    color: '#1976d2'
  },
  chartsGrid: {
    display: 'grid',
    gridTemplateColumns: '2fr 1fr',
    gap: '1.5rem',
    marginBottom: '2rem'
  },
  chartCard: {
    backgroundColor: 'white',
    padding: '1.5rem',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
  },
  chartTitle: {
    fontSize: '1.2rem',
    fontWeight: 'bold',
    marginBottom: '1rem',
    color: '#333'
  },
  complianceGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '1rem'
  },
  complianceCard: {
    backgroundColor: 'white',
    padding: '1rem',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    textAlign: 'center' as const,
    border: '2px solid #4caf50'
  },
  complianceCardWarning: {
    backgroundColor: 'white',
    padding: '1rem',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    textAlign: 'center' as const,
    border: '2px solid #ff9800'
  },
  complianceTitle: {
    fontSize: '1rem',
    fontWeight: 'bold',
    marginBottom: '0.5rem',
    color: '#4caf50'
  },
  complianceTitleWarning: {
    fontSize: '1rem',
    fontWeight: 'bold',
    marginBottom: '0.5rem',
    color: '#ff9800'
  },
  complianceValue: {
    fontSize: '1.5rem',
    fontWeight: 'bold',
    marginBottom: '0.5rem',
    color: '#4caf50'
  },
  complianceValueWarning: {
    fontSize: '1.5rem',
    fontWeight: 'bold',
    marginBottom: '0.5rem',
    color: '#ff9800'
  },
  complianceStatus: {
    fontSize: '0.8rem',
    color: '#666'
  }
};

const Dashboard: React.FC = () => {
  const [metrics, setMetrics] = useState({
    totalEmployees: 0,
    monthlyPayroll: 0,
    taxCompliance: 0,
    pendingApprovals: 0
  });

  useEffect(() => {
    // Simulate API call
    const fetchMetrics = async () => {
      // In a real app, this would be an API call
      setTimeout(() => {
        setMetrics({
          totalEmployees: 156,
          monthlyPayroll: 580000,
          taxCompliance: 98.5,
          pendingApprovals: 3
        });
      }, 1000);
    };

    fetchMetrics();
  }, []);

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Dashboard</h1>

      {/* Key Metrics */}
      <div style={styles.metricsGrid}>
        <div style={styles.metricCard}>
          <div style={styles.metricTitle}>Total Employees</div>
          <div style={styles.metricValue}>{metrics.totalEmployees}</div>
        </div>
        <div style={styles.metricCard}>
          <div style={styles.metricTitle}>Monthly Payroll</div>
          <div style={styles.metricValue}>KES {metrics.monthlyPayroll.toLocaleString()}</div>
        </div>
        <div style={styles.metricCard}>
          <div style={styles.metricTitle}>Tax Compliance</div>
          <div style={styles.metricValue}>{metrics.taxCompliance}%</div>
        </div>
        <div style={styles.metricCard}>
          <div style={styles.metricTitle}>Pending Approvals</div>
          <div style={styles.metricValue}>{metrics.pendingApprovals}</div>
        </div>
      </div>

      {/* Charts Section */}
      <div style={styles.chartsGrid}>
        {/* Payroll Trend */}
        <div style={styles.chartCard}>
          <h3 style={styles.chartTitle}>Payroll Trend (Last 6 Months)</h3>
          <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666' }}>
            Chart visualization would go here
            <br />
            (Recharts integration pending)
          </div>
        </div>

        {/* Department Distribution */}
        <div style={styles.chartCard}>
          <h3 style={styles.chartTitle}>Department Distribution</h3>
          <div style={{ height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666' }}>
            Pie chart would go here
            <br />
            (Recharts integration pending)
          </div>
        </div>
      </div>

      {/* Compliance Overview */}
      <div style={styles.chartCard}>
        <h3 style={styles.chartTitle}>Compliance Overview</h3>
        <div style={styles.complianceGrid}>
          <div style={styles.complianceCard}>
            <div style={styles.complianceTitle}>PAYE</div>
            <div style={styles.complianceValue}>100%</div>
            <div style={styles.complianceStatus}>Up to date</div>
          </div>
          <div style={styles.complianceCard}>
            <div style={styles.complianceTitle}>NSSF</div>
            <div style={styles.complianceValue}>100%</div>
            <div style={styles.complianceStatus}>Up to date</div>
          </div>
          <div style={styles.complianceCardWarning}>
            <div style={styles.complianceTitleWarning}>NHIF</div>
            <div style={styles.complianceValueWarning}>95%</div>
            <div style={styles.complianceStatus}>Due in 5 days</div>
          </div>
          <div style={styles.complianceCard}>
            <div style={styles.complianceTitle}>SHIF</div>
            <div style={styles.complianceValue}>100%</div>
            <div style={styles.complianceStatus}>Up to date</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard; 