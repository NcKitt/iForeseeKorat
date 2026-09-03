// pm2 config for the iForesee read-API. Secrets are read from ./.env (not in git).
module.exports = {
  apps: [
    {
      name: "iforesee-api",
      script: "index.js",
      cwd: "/opt/iforesee-api",
      interpreter: "node",
      exec_mode: "fork",
      instances: 1,
      max_memory_restart: "150M",
      env: {
        NODE_ENV: "production",
        PORT: "3101",
        DB_HOST: "127.0.0.1",
        DB_PORT: "3306",
        DB_NAME: "iforesee_korat",
        DB_USER: "iforesee_reader",
        // DB_PASSWORD is provided via /opt/iforesee-api/.env
      },
    },
  ],
};
