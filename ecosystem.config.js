module.exports = {
  apps: [
    {
      name: 'honest-website',
      script: 'server.js',
      instances: 'max', // Use all CPU cores
      exec_mode: 'cluster',
      wait_ready: true,        // Wait for process.send('ready') before marking online
      listen_timeout: 10000,   // Max wait time (ms) for ready signal
      kill_timeout: 5000,      // Graceful shutdown timeout
      max_restarts: 10,        // Max restarts within restart_delay window
      min_uptime: 5000,        // Min uptime to consider started successfully
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        HOSTNAME: '0.0.0.0',
      },
      env_production: {
        NODE_ENV: 'production',
      },
    },
  ],
};
