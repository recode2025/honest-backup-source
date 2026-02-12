'use client';

import { Skeleton, Card, Row, Col, Spin } from 'antd';

export default function Loading() {
  return (
    <div className="bg-gray-50 min-h-screen">
       {/* Hero Section Skeleton */}
       <div className="w-full h-[600px] bg-gray-200 animate-pulse mb-12" />

       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
         {/* Title Skeleton */}
         <div className="mb-12 text-center flex flex-col items-center">
           <Skeleton.Input active size="large" style={{ width: 300, height: 48, marginBottom: 24 }} />
           <Skeleton.Input active size="default" style={{ width: 600, height: 24 }} />
         </div>

         {/* Grid Skeleton */}
         <div className="flex justify-center mb-8">
            <Spin size="large" />
         </div>
         <Row gutter={[32, 32]}>
            {[1, 2, 3, 4].map((i) => (
              <Col xs={24} sm={12} lg={6} key={i}>
                <Card cover={<div className="h-48 bg-gray-200 animate-pulse" />}>
                  <Skeleton active paragraph={{ rows: 2 }} />
                </Card>
              </Col>
            ))}
         </Row>
       </div>
    </div>
  );
}
