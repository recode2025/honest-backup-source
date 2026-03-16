const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

function convertProxyUrlToDirectUrl(proxyUrl) {
  if (!proxyUrl || !proxyUrl.includes('/api/oss/proxy/')) {
    return proxyUrl; // 已经是直接URL或无效URL，不需要转换
  }

  // 提取对象路径：/api/oss/proxy/uploads/xxx.png-webp -> uploads/xxx.png-webp
  const objectPath = proxyUrl.replace(/.*\/api\/oss\/proxy\//, '');

  // 生成直接OSS URL
  const directUrl = `https://resor-honest.oss-cn-beijing.aliyuncs.com/${objectPath}`;

  return directUrl;
}

async function convertProductImages(dryRun = true) {
  try {
    console.log(dryRun ? '🔍 预览模式 - 检查需要转换的产品图片...' : '🚀 执行模式 - 转换产品图片...');

    const updates = [];

    // 1. 转换产品主图
    console.log('\n📸 处理产品主图...');
    const productsWithMainImage = await prisma.product.findMany({
      where: {
        image: { contains: '/api/oss/proxy/' }
      },
      select: {
        id: true,
        name: true,
        image: true
      }
    });

    for (const product of productsWithMainImage) {
      const newImageUrl = convertProxyUrlToDirectUrl(product.image);
      const name = typeof product.name === 'object' ?
        (product.name.zh || product.name.en) : String(product.name);

      updates.push({
        table: 'Product',
        id: product.id,
        field: 'image',
        name: name,
        oldValue: product.image,
        newValue: newImageUrl
      });

      console.log(`  ID:${product.id} - ${name}`);
      console.log(`    原URL: ${product.image}`);
      console.log(`    新URL: ${newImageUrl}`);
      console.log();
    }

    // 2. 转换产品图片数组
    console.log('🖼️  处理产品图片数组...');
    const productsWithImages = await prisma.product.findMany({
      where: {
        NOT: { images: { isEmpty: true } }
      },
      select: {
        id: true,
        name: true,
        images: true
      }
    });

    for (const product of productsWithImages) {
      const hasProxyImages = product.images.some(img => img.includes('/api/oss/proxy/'));

      if (hasProxyImages) {
        const newImages = product.images.map(img => convertProxyUrlToDirectUrl(img));
        const name = typeof product.name === 'object' ?
          (product.name.zh || product.name.en) : String(product.name);

        updates.push({
          table: 'Product',
          id: product.id,
          field: 'images',
          name: name,
          oldValue: product.images,
          newValue: newImages
        });

        console.log(`  ID:${product.id} - ${name}`);
        console.log(`    图片数量: ${product.images.length}`);
        product.images.forEach((img, index) => {
          if (img.includes('/api/oss/proxy/')) {
            console.log(`      [${index}] 原: ${img}`);
            console.log(`      [${index}] 新: ${newImages[index]}`);
          }
        });
        console.log();
      }
    }

    // 3. 转换新闻图片
    console.log('📰 处理新闻图片...');
    const newsWithProxyImage = await prisma.news.findMany({
      where: {
        image: { contains: '/api/oss/proxy/' }
      },
      select: {
        id: true,
        title: true,
        image: true
      }
    });

    for (const news of newsWithProxyImage) {
      const newImageUrl = convertProxyUrlToDirectUrl(news.image);
      const title = typeof news.title === 'object' ?
        (news.title.zh || news.title.en) : String(news.title);

      updates.push({
        table: 'News',
        id: news.id,
        field: 'image',
        name: title,
        oldValue: news.image,
        newValue: newImageUrl
      });

      console.log(`  ID:${news.id} - ${title}`);
      console.log(`    原URL: ${news.image}`);
      console.log(`    新URL: ${newImageUrl}`);
      console.log();
    }

    // 4. 转换询价附件
    console.log('📎 处理询价附件...');
    const inquiriesWithProxyDrawing = await prisma.inquiry.findMany({
      where: {
        drawingUrl: { contains: '/api/oss/proxy/' }
      },
      select: {
        id: true,
        name: true,
        drawingUrl: true,
        drawingName: true
      }
    });

    for (const inquiry of inquiriesWithProxyDrawing) {
      const newDrawingUrl = convertProxyUrlToDirectUrl(inquiry.drawingUrl);

      updates.push({
        table: 'Inquiry',
        id: inquiry.id,
        field: 'drawingUrl',
        name: `${inquiry.name} - ${inquiry.drawingName}`,
        oldValue: inquiry.drawingUrl,
        newValue: newDrawingUrl
      });

      console.log(`  ID:${inquiry.id} - ${inquiry.name} (${inquiry.drawingName})`);
      console.log(`    原URL: ${inquiry.drawingUrl}`);
      console.log(`    新URL: ${newDrawingUrl}`);
      console.log();
    }

    // 5. 执行更新或显示统计
    console.log(`📊 统计结果: 共 ${updates.length} 项需要更新`);

    if (dryRun) {
      console.log('\n⚠️  这是预览模式，没有实际修改数据');
      console.log('要执行实际转换，请运行: node scripts/convert-product-images.js --execute');
    } else {
      console.log('\n🚀 开始执行数据库更新...');

      for (const update of updates) {
        try {
          if (update.table === 'Product') {
            await prisma.product.update({
              where: { id: update.id },
              data: { [update.field]: update.newValue }
            });
          } else if (update.table === 'News') {
            await prisma.news.update({
              where: { id: update.id },
              data: { [update.field]: update.newValue }
            });
          } else if (update.table === 'Inquiry') {
            await prisma.inquiry.update({
              where: { id: update.id },
              data: { [update.field]: update.newValue }
            });
          }

          console.log(`✅ ${update.table} ID:${update.id} - ${update.name}`);
        } catch (error) {
          console.error(`❌ 更新失败 ${update.table} ID:${update.id}:`, error.message);
        }
      }

      console.log(`\n🎉 转换完成! 成功更新 ${updates.length} 项记录`);
      console.log('现在所有产品、新闻、询价图片都使用直接OSS URL了！');
    }

  } catch (error) {
    console.error('❌ 错误:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// 检查命令行参数
const executeMode = process.argv.includes('--execute');
convertProductImages(!executeMode);