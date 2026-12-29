module.exports = {
  apps: [{
    name: 'honest-website',
    script: 'server.js',
    instances: 1,
    exec_mode: 'fork',
    kill_timeout: 5000,
    max_restarts: 10,
    min_uptime: 5000,
    env: {
      NODE_ENV: 'production',
      PORT: process.env.PORT || 3000,
      HOSTNAME: process.env.BIND_HOST || '127.0.0.1',
    },
  }],
}
