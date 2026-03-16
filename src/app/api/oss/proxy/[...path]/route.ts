import { NextRequest, NextResponse } from 'next/server';
import OSS from 'ali-oss';
import { getOssConfig } from '@/lib/oss';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const config = await getOssConfig();

  if (!config) {
    return new NextResponse(
      `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300"><rect width="300" height="300" fill="#f4f4f5"/><text x="50%" y="50%" font-family="monospace" font-weight="bold" font-size="20" fill="#a1a1aa" dominant-baseline="middle" text-anchor="middle">OSS CONFIG MISSING</text></svg>`,
      { 
        status: 200, // Return 200 so Next/Image treats it as valid image
        headers: { 
            'Content-Type': 'image/svg+xml',
            'Cache-Control': 'no-store' 
        } 
      }
    );
  }

  try {
    const client = new OSS(config);
    // Join path segments to get the object key
    const objectName = path.join('/');
    
    // Get processing params from query
    const processParam = request.nextUrl.searchParams.get('x-oss-process');

    // Helper function to fetch from OSS directly using client
    const fetchFromOss = async (key: string, processCmd?: string) => {
        if (!key) throw new Error('Key is empty');

        const options: any = {};
        if (processCmd) {
            options.process = processCmd;
        }

        try {
            const result = await client.get(key, options);
            return result;
        } catch (err: any) {
            // Log the error for debugging
            console.error(`Fetch error for key: ${key}`, err);
            throw err;
        }
    };

    try {
        // 1. Try fetching exact match (with query process param if any)
        const result = await fetchFromOss(objectName, processParam || undefined);
        return sendResponse(result);
    } catch (error: any) {
        // 2. If Not Found, try fallback strategies (Dot suffix or Hyphen style)
        if ((error.code === 'NoSuchKey' || error.status === 404 || error.message?.includes('not defined')) && !processParam) {
             // Strategy A: Check for dot-separated format suffix (e.g. image.png.webp -> image.png)
             const ext = objectName.split('.').pop()?.toLowerCase();
             if (ext && ['webp', 'jpg', 'png', 'jpeg', 'bmp', 'gif', 'tiff'].includes(ext)) {
                 try {
                     const realKey = objectName.substring(0, objectName.lastIndexOf('.'));
                     if (realKey) {
                        let processCommand = `image/format,${ext}`;
                        if (ext === 'webp') {
                            processCommand += '/quality,q_75'; 
                        } else if (['jpg', 'jpeg'].includes(ext)) {
                            processCommand += '/quality,q_75/interlace,1';
                        }
                        
                        const result = await fetchFromOss(realKey, processCommand);
                        return sendResponse(result);
                     }
                 } catch (e) {
                     // Continue to next strategy if this fails
                 }
             }

             // Strategy B: Check for hyphen-separated style (e.g. image-webp -> image)
             if (objectName.includes('-')) {
             try {
                 const lastDashIndex = objectName.lastIndexOf('-');
                 const realKey = objectName.substring(0, lastDashIndex);
                 const style = objectName.substring(lastDashIndex + 1);
                 
                 // Strategy A: Try with style/xxx
                 try {
                    const result = await fetchFromOss(realKey, `style/${style}`);
                    return sendResponse(result);
                 } catch (styleError) {
                    console.warn(`OSS Style '${style}' failed, trying fallback...`);
                    
                    // Strategy B: If style is a common format, try image/format,xxx
                    if (['webp', 'jpg', 'png', 'jpeg'].includes(style)) {
                        try {
                            let processCommand = `image/format,${style}`;
                            
                            // Optimization for webp: add quality and progressive/interlace options
                            if (style === 'webp') {
                                // quality 75 is a good balance for web
                                processCommand += '/quality,q_75'; 
                            } else if (style === 'jpg' || style === 'jpeg') {
                                // Progressive jpeg + quality
                                processCommand += '/quality,q_75/interlace,1';
                            }

                            const result = await fetchFromOss(realKey, processCommand);
                            return sendResponse(result);
                        } catch (formatError) {
                            console.warn(`OSS Format '${style}' failed.`);
                        }
                    }

                    // Strategy C: Fallback to original image
                    console.warn(`Falling back to original image for ${realKey}`);
                    const result = await fetchFromOss(realKey);
                    return sendResponse(result);
                 }
             } catch (retryError) {
                 console.error('OSS Proxy Retry Error:', retryError);
                 // If even the original file fetch fails, then it's truly 404
             }
        }
        }
        throw error;
    }

  } catch (error: any) {
    console.error('OSS Proxy Error:', error);
    // Return 404 for NoSuchKey, otherwise 500
    if (error.code === 'NoSuchKey' || error.status === 404) {
        return new NextResponse(
            `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300"><rect width="300" height="300" fill="#f4f4f5"/><text x="50%" y="50%" font-family="monospace" font-weight="bold" font-size="20" fill="#a1a1aa" dominant-baseline="middle" text-anchor="middle">NOT FOUND</text></svg>`,
            { 
                status: 200,
                headers: { 
                    'Content-Type': 'image/svg+xml',
                    'Cache-Control': 'public, max-age=60' 
                } 
            }
        );
    }
    return new NextResponse(`OSS Error: ${error.message}`, { status: 500 });
  }
}

function sendResponse(result: any) {
    // Determine content type
    const contentType = result.res.headers['content-type'] || 'application/octet-stream';

    // Return the file content (Buffer)
    return new NextResponse(result.content, {
        headers: {
            'Content-Type': contentType,
            'Cache-Control': 'public, max-age=31536000, immutable'
        }
    });
}
