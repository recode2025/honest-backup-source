const fs = require('fs');
const path = require('path');

console.log('🧹 Cleaning dist directory...');
if (fs.existsSync('dist')) {
    fs.rmSync('dist', { recursive: true, force: true });
}
fs.mkdirSync('dist', { recursive: true });

console.log('📋 Copying standalone build...');
if (!fs.existsSync('.next/standalone')) {
    console.error('❌ Error: .next/standalone not found. Did you set "output: standalone" in next.config.js?');
    process.exit(1);
}

// 复制 standalone 目录的内容到 dist 根目录
const standaloneItems = fs.readdirSync('.next/standalone');
for (const item of standaloneItems) {
    const srcPath = path.join('.next/standalone', item);
    const destPath = path.join('dist', item);
    try {
        fs.cpSync(srcPath, destPath, { recursive: true, force: true });
    } catch (err) {
        if (err.code !== 'EPERM') throw err;
        console.warn(`⚠️  Warning: Could not copy ${item} (Permission Denied)`);
    }
}

console.log('🎨 Copying static assets...');
// 静态资源
if (fs.existsSync('.next/static')) {
    fs.mkdirSync('dist/.next', { recursive: true });
    fs.cpSync('.next/static', 'dist/.next/static', { recursive: true, force: true });
}

if (fs.existsSync('public')) {
    fs.cpSync('public', 'dist/public', { recursive: true, force: true });
}

console.log('⚙️  Copying config files...');
if (fs.existsSync('.env')) fs.copyFileSync('.env', 'dist/.env');
if (fs.existsSync('ecosystem.config.js')) fs.copyFileSync('ecosystem.config.js', 'dist/ecosystem.config.js');

console.log('✅ Build complete! Files are in dist/');