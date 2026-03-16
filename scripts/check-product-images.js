const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkProductImages() {
  try {
    console.log('🔍 检查产品图片URL格式...');

    // 1. 检查产品主图
    const productsWithMainImage = await prisma.product.findMany({
      where: {
        image: { not: null }
      },
      select: {
        id: true,
        name: true,
        image: true
      },
      take: 10
    });

    console.log('\n📸 产品主图样例:');
    productsWithMainImage.forEach(product => {
      const name = typeof product.name === 'object' ?
        (product.name.zh || product.name.en || JSON.stringify(product.name)) :
        String(product.name);
      console.log(`  ID:${product.id} - ${name}`);
      console.log(`    图片: ${product.image}`);
      console.log(`    格式: ${product.image?.includes('/api/oss/proxy/') ? '❌ 代理URL' : '✅ 直接URL'}`);
      console.log();
    });

    // 2. 检查产品图片数组
    const productsWithImages = await prisma.product.findMany({
      where: {
        images: { isEmpty: false }
      },
      select: {
        id: true,
        name: true,
        images: true
      },
      take: 5
    });

    console.log('\n🖼️  产品图片数组样例:');
    productsWithImages.forEach(product => {
      const name = typeof product.name === 'object' ?
        (product.name.zh || product.name.en || JSON.stringify(product.name)) :
        String(product.name);
      console.log(`  ID:${product.id} - ${name}`);
      console.log(`    图片数量: ${product.images.length}`);
      product.images.forEach((img, index) => {
        console.log(`      [${index}]: ${img}`);
        console.log(`           格式: ${img.includes('/api/oss/proxy/') ? '❌ 代理URL' : '✅ 直接URL'}`);
      });
      console.log();
    });

    // 3. 统计需要转换的数量
    const mainImageCount = await prisma.product.count({
      where: {
        image: { contains: '/api/oss/proxy/' }
      }
    });

    const productsWithProxyImages = await prisma.product.findMany({
      where: {
        images: { hasSome: ['/api/oss/proxy/'] }
      },
      select: { images: true }
    });

    // 计算数组中的代理URL总数
    let arrayImageCount = 0;
    for (const product of productsWithProxyImages) {
      arrayImageCount += product.images.filter(img => img.includes('/api/oss/proxy/')).length;
    }

    console.log('\n📊 统计结果:');
    console.log(`  需要转换的产品主图: ${mainImageCount} 个`);
    console.log(`  需要转换的产品数组图片: ${arrayImageCount} 个`);
    console.log(`  总计需要转换: ${mainImageCount + arrayImageCount} 个产品图片`);

    // 4. 检查新闻图片
    const newsWithProxyImage = await prisma.news.count({
      where: {
        image: { contains: '/api/oss/proxy/' }
      }
    });

    console.log(`  需要转换的新闻图片: ${newsWithProxyImage} 个`);

    // 5. 检查询价附件
    const inquiryWithProxyDrawing = await prisma.inquiry.count({
      where: {
        drawingUrl: { contains: '/api/oss/proxy/' }
      }
    });

    console.log(`  需要转换的询价附件: ${inquiryWithProxyDrawing} 个`);

    const totalNeedConvert = mainImageCount + arrayImageCount + newsWithProxyImage + inquiryWithProxyDrawing;
    console.log(`\n🎯 全部需要转换: ${totalNeedConvert} 个图片/文件`);

  } catch (error) {
    console.error('❌ 错误:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkProductImages();