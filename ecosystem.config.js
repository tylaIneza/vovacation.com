// PM2 process definition for running the Next.js standalone server on a VPS
// without Docker. Deploy `.next/standalone`, `.next/static`, and `public`,
// then run `pm2 start ecosystem.config.js`.
module.exports = {
  apps: [
    {
      name: "vovacation",
      script: "server.js",
      cwd: __dirname,
      instances: "max",
      exec_mode: "cluster",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
    },
  ],
};
