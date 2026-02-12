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
    return new NextResponse('OSS Config not found', { status: 500 });
  }

  try {
    const client = new OSS(config);
    // Join path segments to get the object key
    const objectName = path.join('/');
    
    // Get processing params from query
    const processParam = request.nextUrl.searchParams.get('x-oss-process');

    // Helper function to fetch from OSS via signed URL
    const fetchFromOss = async (key: string, process?: string) => {
        const options: any = {
            expires: 3600,
            method: 'GET'
        };
        if (process) {
            options.process = process;
        }

        // Generate signed URL
        const signedUrl = client.signatureUrl(key, options);
        
        // Fetch the content
        const response = await fetch(signedUrl);
        
        if (response.status === 404) {
            throw new Error('NoSuchKey');
        }
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`OSS Error ${response.status}: ${errorText}`);
        }

        return response;
    };

    try {
        // 1. Try fetching exact match (with query process param if any)
        const response = await fetchFromOss(objectName, processParam || undefined);
        return sendResponse(response);
    } catch (error: any) {
        // 2. If Not Found, and no process param, and has hyphen -> Try style handling
        if (error.message === 'NoSuchKey' && !processParam && objectName.includes('-')) {
             try {
                 const lastDashIndex = objectName.lastIndexOf('-');
                 const realKey = objectName.substring(0, lastDashIndex);
                 const style = objectName.substring(lastDashIndex + 1);
                 
                 // Strategy A: Try with style/xxx
                 try {
                    const response = await fetchFromOss(realKey, `style/${style}`);
                    return sendResponse(response);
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

                            const response = await fetchFromOss(realKey, processCommand);
                            return sendResponse(response);
                        } catch (formatError) {
                            console.warn(`OSS Format '${style}' failed.`);
                        }
                    }

                    // Strategy C: Fallback to original image
                    console.warn(`Falling back to original image for ${realKey}`);
                    const response = await fetchFromOss(realKey);
                    return sendResponse(response);
                 }
             } catch (retryError) {
                 console.error('OSS Proxy Retry Error:', retryError);
                 // If even the original file fetch fails, then it's truly 404
             }
        }
        throw error;
    }

  } catch (error) {
    console.error('OSS Proxy Error:', error);
    return new NextResponse('File not found or Access Denied', { status: 404 });
  }
}

function sendResponse(response: Response) {
    // Determine content type
    const contentType = response.headers.get('content-type') || 'application/octet-stream';

    // Return the file content stream
    return new NextResponse(response.body, {
        headers: {
            'Content-Type': contentType,
            'Cache-Control': 'public, max-age=31536000, immutable'
        }
    });
}
