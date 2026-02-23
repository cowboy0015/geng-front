module.exports = {
  apps: [
    {
      name: "geng-raydium", // 应用名称
      script: "yarn",
      args: "start",
      interpreter: "none",                  
      instances: 1,            // 单实例，或改成 "max" 使用多核
      autorestart: true,       // 服务崩溃时自动重启
      watch: false,            // 是否监听文件变化（生产建议 false）
      max_memory_restart: "1G",// 内存超过 1GB 自动重启

      // 日志路径配置
      output: "~/.pm2/logs/geng-frontend-out.log",
      error: "~/.pm2/logs/geng-frontend-error.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss",
      // 定时重启（每天凌晨 1 点自动重启）
      cron_restart: "0 1 * * *",

      // 环境变量
      env: {
        NODE_ENV: "development"
      },
      env_production: {
        NODE_ENV: "production"
      }
    }
  ]
};
